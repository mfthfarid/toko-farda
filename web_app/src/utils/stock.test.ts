import { describe, expect, it } from 'vitest';
import { formatStokText } from './stock';

describe('formatStokText', () => {
  it('memformat stok dengan pemisah ribuan Indonesia', () => {
    expect(formatStokText(1240)).toBe('Stok: 1.240');
    expect(formatStokText(12)).toBe('Stok: 12');
    expect(formatStokText(1000000)).toBe('Stok: 1.000.000');
  });

  it('menampilkan "Stok habis" untuk stok 0 atau negatif', () => {
    expect(formatStokText(0)).toBe('Stok habis');
    expect(formatStokText(-5)).toBe('Stok habis');
  });

  it('menangani nilai tidak valid atau pecahan secara aman', () => {
    expect(formatStokText(Number.NaN)).toBe('Stok habis');
    expect(formatStokText(15.9)).toBe('Stok: 15');
  });
});
