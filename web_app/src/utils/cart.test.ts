import { describe, expect, it } from 'vitest';
import type { Product } from '../types/api';
import {
  countCartItems,
  resolveCartItem,
  sanitizeCartLines,
  toPricedCartLines,
} from './cart';
import { hitungTotal } from './currency';

const sampleProduct: Product = {
  id: 'p-1',
  nama: 'Beras Ramos',
  kategoriId: 'kat-1',
  kategoriNama: 'Sembako',
  satuan: [
    { id: 'u-5kg', label: '5 kg', harga: 68500, stok: 3, menipis: true, isBaseUnit: true },
    { id: 'u-10kg', label: '10 kg', harga: 135000, stok: 0, menipis: false, isBaseUnit: false },
  ],
};

describe('sanitizeCartLines', () => {
  it('hanya menyimpan productId, unitId, dan qty yang sah serta menggabungkan duplikat', () => {
    const result = sanitizeCartLines([
      { productId: 'p-1', unitId: 'u-5kg', qty: 2, harga: 99999, nama: 'Palsu' },
      { productId: 'p-1', unitId: 'u-5kg', qty: 1 },
      { productId: '', unitId: 'u-1', qty: 1 },
      { productId: 'p-2', unitId: 'u-1', qty: 0 },
      { productId: 'p-3', unitId: 'u-1', qty: -2 },
      { productId: 'p-4', unitId: 'u-1', qty: 2.9 },
      null,
      'invalid',
    ]);

    expect(result).toEqual([
      { productId: 'p-1', unitId: 'u-5kg', qty: 3 },
      { productId: 'p-4', unitId: 'u-1', qty: 2 },
    ]);
  });

  it('mengembalikan array kosong jika input bukan array', () => {
    expect(sanitizeCartLines(undefined)).toEqual([]);
    expect(sanitizeCartLines({})).toEqual([]);
  });
});

describe('resolveCartItem', () => {
  it('menandai loading saat query belum selesai', () => {
    const res = resolveCartItem({ productId: 'p-1', unitId: 'u-5kg', qty: 1 }, undefined);
    expect(res.status).toBe('loading');
    expect(res.effectiveQty).toBe(0);
  });

  it('menandai ok saat stok mencukupi', () => {
    const res = resolveCartItem(
      { productId: 'p-1', unitId: 'u-5kg', qty: 2 },
      { isLoading: false, isError: false, product: sampleProduct },
    );
    expect(res.status).toBe('ok');
    expect(res.effectiveQty).toBe(2);
    expect(res.lineSubtotal).toBe(137000);
  });

  it('menandai stock_reduced dan membatasi effectiveQty ke stok terbaru', () => {
    const res = resolveCartItem(
      { productId: 'p-1', unitId: 'u-5kg', qty: 5 },
      { isLoading: false, isError: false, product: sampleProduct },
    );
    expect(res.status).toBe('stock_reduced');
    expect(res.effectiveQty).toBe(3);
    expect(res.lineSubtotal).toBe(205500);
  });

  it('menandai out_of_stock saat stok satuan 0', () => {
    const res = resolveCartItem(
      { productId: 'p-1', unitId: 'u-10kg', qty: 1 },
      { isLoading: false, isError: false, product: sampleProduct },
    );
    expect(res.status).toBe('out_of_stock');
    expect(res.effectiveQty).toBe(0);
    expect(res.lineSubtotal).toBe(0);
  });

  it('menandai unavailable saat API mengembalikan 404', () => {
    const res = resolveCartItem(
      { productId: 'p-hilang', unitId: 'u-1', qty: 1 },
      { isLoading: false, isError: true, status: 404 },
    );
    expect(res.status).toBe('unavailable');
    expect(res.effectiveQty).toBe(0);
  });

  it('menandai unavailable saat satuan tidak lagi dijual', () => {
    const res = resolveCartItem(
      { productId: 'p-1', unitId: 'u-lama', qty: 1 },
      { isLoading: false, isError: false, product: sampleProduct },
    );
    expect(res.status).toBe('unavailable');
    expect(res.effectiveQty).toBe(0);
  });

  it('menandai error saat gagal selain 404', () => {
    const res = resolveCartItem(
      { productId: 'p-1', unitId: 'u-5kg', qty: 1 },
      { isLoading: false, isError: true, status: 500 },
    );
    expect(res.status).toBe('error');
  });

  it('terintegrasi dengan hitungTotal tanpa ongkir', () => {
    const items = [
      resolveCartItem(
        { productId: 'p-1', unitId: 'u-5kg', qty: 2 },
        { isLoading: false, isError: false, product: sampleProduct },
      ),
      resolveCartItem(
        { productId: 'p-1', unitId: 'u-10kg', qty: 1 },
        { isLoading: false, isError: false, product: sampleProduct },
      ),
    ];
    const totals = hitungTotal(toPricedCartLines(items), 0);
    expect(totals).toEqual({ subtotal: 137000, ongkir: 0, total: 137000 });
  });
});

describe('countCartItems', () => {
  it('memakai jumlah baris tersimpan saat keranjang kosong atau masih memuat', () => {
    expect(countCartItems([], 0)).toBe(0);

    const loadingItems = [
      resolveCartItem(
        { productId: 'p-1', unitId: 'u-5kg', qty: 1 },
        { isLoading: false, isError: false, product: sampleProduct },
      ),
      resolveCartItem({ productId: 'p-2', unitId: 'u-1', qty: 2 }, undefined),
    ];
    expect(countCartItems(loadingItems, 2)).toBe(2);
  });

  it('hanya menghitung baris yang ikut subtotal setelah data termuat', () => {
    const items = [
      resolveCartItem(
        { productId: 'p-1', unitId: 'u-5kg', qty: 2 },
        { isLoading: false, isError: false, product: sampleProduct },
      ),
      resolveCartItem(
        { productId: 'p-1', unitId: 'u-10kg', qty: 1 },
        { isLoading: false, isError: false, product: sampleProduct },
      ),
      resolveCartItem(
        { productId: 'p-hilang', unitId: 'u-1', qty: 1 },
        { isLoading: false, isError: true, status: 404 },
      ),
      resolveCartItem(
        { productId: 'p-err', unitId: 'u-1', qty: 1 },
        { isLoading: false, isError: true, status: 500 },
      ),
    ];
    expect(countCartItems(items, 4)).toBe(1);
  });

  it('tetap menghitung item dengan stok berkurang karena masih ikut subtotal', () => {
    const items = [
      resolveCartItem(
        { productId: 'p-1', unitId: 'u-5kg', qty: 5 },
        { isLoading: false, isError: false, product: sampleProduct },
      ),
    ];
    expect(countCartItems(items, 1)).toBe(1);
  });
});
