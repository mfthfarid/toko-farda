import { formatRupiah, type Rupiah } from '../utils/currency';

export interface OrderSummaryProps {
  itemCount: number;
  subtotal: Rupiah;
  shippingFee?: Rupiah;
  shippingLabel?: string;
  showShipping?: boolean;
  total: Rupiah;
  totalLabel?: string;
  note?: string;
}

export function OrderSummary({
  itemCount,
  subtotal,
  shippingFee = 0,
  shippingLabel = 'Ongkos Kirim',
  showShipping = true,
  total,
  totalLabel = 'Total Bayar',
  note,
}: OrderSummaryProps) {
  return (
    <section
      aria-label="Rincian biaya"
      className="rounded-[12px] border border-line bg-white p-4 text-[14px]"
    >
      <h2 className="mb-3 text-[16px] font-extrabold text-ink">Rincian Biaya</h2>

      <div className="flex items-center justify-between py-1">
        <span className="text-mute">Subtotal Produk ({itemCount} barang)</span>
        <span className="font-bold text-ink tabular-nums">
          {formatRupiah(subtotal)}
        </span>
      </div>

      {showShipping && (
        <div className="flex items-center justify-between py-1">
          <span className="text-mute">{shippingLabel}</span>
          <span className="font-bold text-ink tabular-nums">
            {shippingFee === 0 ? 'Gratis' : formatRupiah(shippingFee)}
          </span>
        </div>
      )}

      <div className="my-3 h-[3px] w-full rounded-full bg-ink" aria-hidden="true" />

      <div className="flex items-end justify-between gap-2">
        <span className="text-[15px] font-bold text-ink">{totalLabel}</span>
        <span className="text-[22px] font-extrabold leading-none text-brand tabular-nums">
          {formatRupiah(total)}
        </span>
      </div>

      {note && <p className="mt-2.5 text-[12px] leading-4 text-mute">{note}</p>}
    </section>
  );
}
