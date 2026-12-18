import { describe, expect, it } from 'vitest';
import { fetchProductsMock } from './mockAdapter';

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