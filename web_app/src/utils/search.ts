import type { Product, ProductUnit } from '../types/api';

export const SEARCH_DEBOUNCE_MS = 250;
export const SEARCH_MIN_CHARS = 2;
export const SEARCH_MAX_LENGTH = 64;
export const SEARCH_DROPDOWN_LIMIT = 6;

export interface HighlightPart {
  text: string;
  match: boolean;
}

/**
 * Memotong input pencarian maksimal SEARCH_MAX_LENGTH karakter saat mengetik
 * tanpa menghilangkan spasi di tengah atau akhir yang sedang diketik pengguna.
 */
export function clampSearchInput(raw: string): string {
  return raw.slice(0, SEARCH_MAX_LENGTH);
}

/**
 * Menormalkan teks pencarian: memangkas spasi di tepi dan membatasi panjang
 * maksimal SEARCH_MAX_LENGTH karakter.
 */
export function normalizeSearchQuery(raw: string): string {
  return raw.trim().slice(0, SEARCH_MAX_LENGTH);
}

/**
 * Menentukan apakah teks pencarian sudah memenuhi syarat pencarian instan
 * (minimal 2 karakter setelah dinormalkan).
 */
export function isInstantSearchEligible(raw: string): boolean {
  return normalizeSearchQuery(raw).length >= SEARCH_MIN_CHARS;
}

/**
 * Membangun URL katalog untuk query pencarian dengan encodeURIComponent.
 */
export function buildCatalogSearchUrl(rawQuery: string): string {
  const normalized = normalizeSearchQuery(rawQuery);
  if (!normalized) {
    return '/katalog';
  }
  return `/katalog?q=${encodeURIComponent(normalized)}`;
}

/**
 * Memecah nama produk menjadi segmen biasa dan segmen cocok pada awalan nama
 * atau awalan kata (setelah spasi), tidak peka huruf besar-kecil.
 */
export function highlightWordPrefix(text: string, rawQuery: string): HighlightPart[] {
  const query = normalizeSearchQuery(rawQuery).toLowerCase();
  if (!query || !text) {
    return text ? [{ text, match: false }] : [];
  }

  const lowerText = text.toLowerCase();
  const matchIndexes: number[] = [];

  // Cek awalan nama
  if (lowerText.startsWith(query)) {
    matchIndexes.push(0);
  } else {
    // Cek awalan kata setelah spasi
    let searchFrom = 0;
    while (searchFrom < lowerText.length) {
      const spaceIdx = lowerText.indexOf(' ', searchFrom);
      if (spaceIdx === -1) break;
      const wordStart = spaceIdx + 1;
      if (lowerText.startsWith(query, wordStart)) {
        matchIndexes.push(wordStart);
        break;
      }
      searchFrom = wordStart;
    }
  }

  if (matchIndexes.length === 0) {
    return [{ text, match: false }];
  }

  const start = matchIndexes[0]!;
  const end = Math.min(start + query.length, text.length);
  const parts: HighlightPart[] = [];

  if (start > 0) {
    parts.push({ text: text.slice(0, start), match: false });
  }
  parts.push({ text: text.slice(start, end), match: true });
  if (end < text.length) {
    parts.push({ text: text.slice(end), match: false });
  }

  return parts;
}

/**
 * Memilih satuan tampil produk (konsisten dengan ProductCard):
 * satuan pertama berstok > 0, atau satuan pertama bila semua habis.
 */
export function getDisplayUnit(product: Pick<Product, 'satuan'>): ProductUnit | undefined {
  return product.satuan.find((u) => u.stok > 0) ?? product.satuan[0];
}

/**
 * Menyembunyikan kolom pencarian di header pada rute /keranjang, /masuk, dan /checkout/*.
 */
export function shouldHideHeaderSearch(pathname: string): boolean {
  return (
    pathname === '/keranjang' ||
    pathname.startsWith('/keranjang/') ||
    pathname === '/masuk' ||
    pathname.startsWith('/masuk/') ||
    pathname === '/checkout' ||
    pathname.startsWith('/checkout/')
  );
}
