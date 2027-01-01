const stockNumberFormat = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

/**
 * Memformat teks stok untuk satu satuan dari nilai API tanpa perhitungan ulang.
 * Contoh: `1240` -> `"Stok: 1.240"`, `0` -> `"Stok habis"`.
 */
export function formatStokText(stok: number): string {
  if (!Number.isFinite(stok) || stok <= 0) {
    return 'Stok habis';
  }
  return `Stok: ${stockNumberFormat.format(Math.floor(stok))}`;
}
