import { describe, expect, it } from 'vitest';
import {
  SEARCH_MAX_LENGTH,
  buildCatalogSearchUrl,
  clampSearchInput,
  getDisplayUnit,
  highlightWordPrefix,
  isInstantSearchEligible,
  normalizeSearchQuery,
  shouldHideHeaderSearch,
} from './search';

describe('normalizeSearchQuery & clampSearchInput', () => {
  it('memangkas spasi di tepi dan membatasi panjang maksimal 64 karakter', () => {
    expect(normalizeSearchQuery('   Roma Kelapa   ')).toBe('Roma Kelapa');
    const longText = `  ${'a'.repeat(80)}  `;
    expect(normalizeSearchQuery(longText)).toHaveLength(SEARCH_MAX_LENGTH);
    expect(clampSearchInput('a'.repeat(80))).toHaveLength(SEARCH_MAX_LENGTH);
  });

  it('mempertahankan spasi saat mengetik pada clampSearchInput', () => {
    expect(clampSearchInput('Roma ')).toBe('Roma ');
  });
});

describe('isInstantSearchEligible', () => {
  it('mensyaratkan minimal 2 karakter setelah di-trim', () => {
    expect(isInstantSearchEligible('')).toBe(false);
    expect(isInstantSearchEligible('   ')).toBe(false);
    expect(isInstantSearchEligible('R')).toBe(false);
    expect(isInstantSearchEligible(' R ')).toBe(false);
    expect(isInstantSearchEligible('Ro')).toBe(true);
    expect(isInstantSearchEligible('  Ro  ')).toBe(true);
  });
});

describe('buildCatalogSearchUrl', () => {
  it('membangun URL dengan encodeURIComponent dan menghapus spasi di tepi', () => {
    expect(buildCatalogSearchUrl('')).toBe('/katalog');
    expect(buildCatalogSearchUrl('   ')).toBe('/katalog');
    expect(buildCatalogSearchUrl('  Roma Kelapa  ')).toBe('/katalog?q=Roma%20Kelapa');
    expect(buildCatalogSearchUrl('100% & A_B')).toBe('/katalog?q=100%25%20%26%20A_B');
  });

  it('memotong query lebih dari 64 karakter sebelum di-encode', () => {
    const longQuery = 'b'.repeat(75);
    expect(buildCatalogSearchUrl(longQuery)).toBe(
      `/katalog?q=${'b'.repeat(SEARCH_MAX_LENGTH)}`,
    );
  });
});

describe('highlightWordPrefix', () => {
  it('menebalkan bagian awal nama yang cocok tanpa membedakan huruf besar-kecil', () => {
    expect(highlightWordPrefix('Roma Kelapa', 'ro')).toEqual([
      { text: 'Ro', match: true },
      { text: 'ma Kelapa', match: false },
    ]);
  });

  it('menebalkan bagian awal kata setelah spasi', () => {
    expect(highlightWordPrefix('Sabun Rose', 'RO')).toEqual([
      { text: 'Sabun ', match: false },
      { text: 'Ro', match: true },
      { text: 'se', match: false },
    ]);
  });

  it('tidak menebalkan kecocokan di tengah kata', () => {
    expect(highlightWordPrefix('Prorata', 'ro')).toEqual([
      { text: 'Prorata', match: false },
    ]);
  });

  it('mengembalikan teks asli bila query kosong', () => {
    expect(highlightWordPrefix('Roma Kelapa', '   ')).toEqual([
      { text: 'Roma Kelapa', match: false },
    ]);
  });
});

describe('getDisplayUnit', () => {
  it('memilih satuan pertama berstok > 0, atau satuan pertama bila semua habis', () => {
    expect(
      getDisplayUnit({
        satuan: [
          { id: '1', label: '500 gr', harga: 5000, stok: 0, menipis: false, isBaseUnit: true },
          { id: '2', label: '1 kg', harga: 10000, stok: 3, menipis: true, isBaseUnit: false },
        ],
      })?.id,
    ).toBe('2');

    expect(
      getDisplayUnit({
        satuan: [
          { id: '1', label: '500 gr', harga: 5000, stok: 0, menipis: false, isBaseUnit: true },
          { id: '2', label: '1 kg', harga: 10000, stok: 0, menipis: false, isBaseUnit: false },
        ],
      })?.id,
    ).toBe('1');
  });
});

describe('shouldHideHeaderSearch', () => {
  it('menyembunyikan pencarian di /keranjang, /masuk, dan /checkout/*', () => {
    expect(shouldHideHeaderSearch('/keranjang')).toBe(true);
    expect(shouldHideHeaderSearch('/masuk')).toBe(true);
    expect(shouldHideHeaderSearch('/checkout/alamat')).toBe(true);
    expect(shouldHideHeaderSearch('/checkout/konfirmasi')).toBe(true);
  });

  it('menampilkan pencarian di beranda, katalog, dan detail', () => {
    expect(shouldHideHeaderSearch('/')).toBe(false);
    expect(shouldHideHeaderSearch('/katalog')).toBe(false);
    expect(shouldHideHeaderSearch('/produk/1')).toBe(false);
  });
});
