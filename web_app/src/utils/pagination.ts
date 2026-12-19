/**
 * Logika murni pagination (bagian 4.7 DESIGN_HANDOFF.md): penjendelaan nomor
 * halaman serta pembatasan nilai halaman yang tidak valid atau melebihi total.
 * Diekstrak dari komponen agar dapat diuji unit tanpa React.
 */

export type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

/** Membaca parameter `?hal=`; nilai tidak valid (kosong, non-bulat, < 1) menjadi 1. */
export function parsePageParam(raw: string | null): number {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1) return 1;
  return num;
}

/** Jumlah halaman; minimal 1 agar daftar kosong tetap dianggap halaman 1. */
export function countTotalPages(totalItems: number, pageSize: number): number {
  return Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));
}

/** Membatasi halaman ke rentang 1..totalPages; nilai tidak valid menjadi 1, nilai melebihi total menjadi halaman terakhir. */
export function clampPage(page: number, totalPages: number): number {
  if (!Number.isInteger(page) || page < 1) return 1;
  return Math.min(page, Math.max(1, totalPages));
}

/** Jendela nomor halaman untuk tampilan >= 640px: `1 … n-1 n n+1 … total`. */
export function buildDesktopPages(
  current: number,
  totalPages: number,
): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const tokens: PageToken[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(totalPages - 1, current + 1);

  if (left > 2) tokens.push('ellipsis-left');
  for (let p = left; p <= right; p += 1) {
    tokens.push(p);
  }
  if (right < totalPages - 1) tokens.push('ellipsis-right');
  tokens.push(totalPages);

  return tokens;
}

/** Jendela nomor halaman untuk tampilan < 640px: tiga angka di sekitar halaman aktif. */
export function buildMobilePages(current: number, totalPages: number): number[] {
  if (totalPages <= 3) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (current === 1) return [1, 2, 3];
  if (current === totalPages) return [totalPages - 2, totalPages - 1, totalPages];
  return [current - 1, current, current + 1];
}

/**
 * Mendeteksi permintaan halaman di luar rentang: respons berisi `items` kosong
 * padahal `totalItems` > 0 berarti nomor halaman melebihi halaman terakhir.
 * Mengembalikan halaman terakhir sebagai tujuan koreksi URL, atau `null` bila
 * tidak perlu koreksi (hasil memang kosong atau halaman masih valid).
 */
export function resolveOutOfRangePage(params: {
  hal: number;
  itemCount: number;
  totalItems: number;
  pageSize: number;
}): number | null {
  const { hal, itemCount, totalItems, pageSize } = params;
  if (itemCount !== 0 || totalItems <= 0) return null;
  const totalPages = countTotalPages(totalItems, pageSize);
  return hal > totalPages ? totalPages : null;
}

export type CatalogListState = 'skeleton' | 'error' | 'empty' | 'content';

/**
 * Menentukan tampilan daftar katalog. Saat halaman di luar rentang sedang
 * dikoreksi atau data yang ada masih placeholder, tampilkan skeleton; EmptyState
 * hanya untuk data final (bukan placeholder) yang memang kosong.
 */
export function resolveCatalogListState(params: {
  isLoading: boolean;
  isError: boolean;
  isPlaceholderData: boolean;
  outOfRangePage: number | null;
  itemCount: number;
}): CatalogListState {
  if (params.isLoading) return 'skeleton';
  if (params.isError) return 'error';
  if (params.outOfRangePage !== null) return 'skeleton';
  if (params.itemCount === 0) {
    return params.isPlaceholderData ? 'skeleton' : 'empty';
  }
  return 'content';
}