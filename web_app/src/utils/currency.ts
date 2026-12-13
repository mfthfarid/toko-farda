/** Bilangan bulat rupiah, tidak pernah desimal. */
export type Rupiah = number;

export interface PricedCartLine {
  harga: Rupiah;
  qty: number;
}

export interface TotalBreakdown {
  subtotal: Rupiah;
  ongkir: Rupiah;
  total: Rupiah;
}

const idrNumberFormat = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

/** Memformat angka rupiah menjadi string seperti `Rp28.000` tanpa spasi atau desimal. */
export function formatRupiah(amount: Rupiah): string {
  if (!Number.isFinite(amount)) {
    return 'Rp0';
  }
  const rounded = Math.round(amount);
  const absFormatted = idrNumberFormat.format(Math.abs(rounded));
  return rounded < 0 ? `-Rp${absFormatted}` : `Rp${absFormatted}`;
}

/** Menghitung subtotal, ongkir, dan total akhir (tanpa biaya layanan). */
export function hitungTotal(
  lines: ReadonlyArray<PricedCartLine>,
  ongkir: Rupiah = 0,
): TotalBreakdown {
  const safeOngkir = Number.isFinite(ongkir) ? Math.max(0, Math.round(ongkir)) : 0;
  const subtotal = lines.reduce((acc, line) => {
    const harga = Number.isFinite(line.harga) ? Math.max(0, Math.round(line.harga)) : 0;
    const qty = Number.isFinite(line.qty) ? Math.max(0, Math.floor(line.qty)) : 0;
    return acc + harga * qty;
  }, 0);

  return {
    subtotal,
    ongkir: safeOngkir,
    total: subtotal + safeOngkir,
  };
}
