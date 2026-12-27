import { describe, expect, it } from 'vitest';
import { fetchCategoriesMock, fetchProductByIdMock, fetchProductsMock } from './mockAdapter';

// Adapter mock harus berperilaku seperti endpoint publik backend: halaman di
// luar rentang menghasilkan items kosong dengan total yang benar, agar logika
// koreksi URL di CatalogPage dapat diuji terhadapnya.
describe('fetchProductsMock — halaman di luar rentang', () => {
  it('halaman melebihi total menghasilkan items kosong dengan total benar', async () => {
    const res = await fetchProductsMock({ hal: 99, perHal: 24 });
    expect(res.items).toEqual([]);
    expect(res.total).toBeGreaterThan(0);
  });

  it('halaman terakhir tetap berisi items dengan total yang sama', async () => {
    const first = await fetchProductsMock({ hal: 1, perHal: 24 });
    const totalPages = Math.ceil(first.total / 24);
    const last = await fetchProductsMock({ hal: totalPages, perHal: 24 });
    expect(last.items.length).toBeGreaterThan(0);
    expect(last.total).toBe(first.total);
  });
});

describe('mockAdapter — kesesuaian kontrak B2', () => {
  it('kategori memuat id, nama, dan jumlahProduk bertipe number', async () => {
    const res = await fetchCategoriesMock();
    expect(res.items.length).toBeGreaterThan(0);
    for (const cat of res.items) {
      expect(typeof cat.id).toBe('string');
      expect(typeof cat.nama).toBe('string');
      expect(typeof cat.jumlahProduk).toBe('number');
    }
  });

  it('setiap satuan produk memuat menipis dan isBaseUnit bertipe boolean', async () => {
    const res = await fetchProductByIdMock('prod-3');
    expect(res.item.satuan.length).toBeGreaterThan(0);
    for (const unit of res.item.satuan) {
      expect(typeof unit.menipis).toBe('boolean');
      expect(typeof unit.isBaseUnit).toBe('boolean');
    }
    expect(res.item.satuan[0]?.menipis).toBe(true);
  });
});