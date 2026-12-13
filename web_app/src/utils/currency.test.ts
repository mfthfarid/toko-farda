import { describe, expect, it } from 'vitest';
import { formatRupiah, hitungTotal } from './currency';

describe('formatRupiah', () => {
  it('memformat nol menjadi Rp0', () => {
    expect(formatRupiah(0)).toBe('Rp0');
  });

  it('memformat ribuan dengan pemisah titik tanpa spasi dan tanpa desimal', () => {
    expect(formatRupiah(28000)).toBe('Rp28.000');
    expect(formatRupiah(1500)).toBe('Rp1.500');
    expect(formatRupiah(1250000)).toBe('Rp1.250.000');
  });

  it('membulatkan nilai pecahan dan menangani angka negatif', () => {
    expect(formatRupiah(28000.4)).toBe('Rp28.000');
    expect(formatRupiah(-15000)).toBe('-Rp15.000');
  });

  it('mengembalikan Rp0 untuk nilai tidak valid', () => {
    expect(formatRupiah(Number.NaN)).toBe('Rp0');
    expect(formatRupiah(Number.POSITIVE_INFINITY)).toBe('Rp0');
  });
});

describe('hitungTotal', () => {
  it('menjumlahkan subtotal dan ongkir tanpa biaya layanan', () => {
    const result = hitungTotal(
      [
        { harga: 28000, qty: 2 },
        { harga: 17500, qty: 1 },
      ],
      8000,
    );

    expect(result).toEqual({
      subtotal: 73500,
      ongkir: 8000,
      total: 81500,
    });
  });

  it('mengembalikan total 0 untuk keranjang kosong tanpa ongkir', () => {
    expect(hitungTotal([])).toEqual({
      subtotal: 0,
      ongkir: 0,
      total: 0,
    });
  });
});
