import { ShoppingCart } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCartDetails } from '../../hooks/useCartDetails';
import { formatRupiah } from '../../utils/currency';

/**
 * Bar keranjang mobile ("N barang • Rp…") yang menempel tepat di atas BottomNav
 * tanpa celah (bagian 3). Disembunyikan saat keranjang kosong, di desktop,
 * di alur masuk/checkout, di /keranjang, dan di halaman detail produk.
 */
export function CartBar() {
  const { storedLineCount, itemCount, totals, isLoading } = useCartDetails();
  const [isBumping, setIsBumping] = useState(false);
  const prevCountRef = useRef(itemCount);
  const prevSubtotalRef = useRef(totals.subtotal);

  useEffect(() => {
    const changed =
      itemCount !== prevCountRef.current ||
      totals.subtotal !== prevSubtotalRef.current;
    prevCountRef.current = itemCount;
    prevSubtotalRef.current = totals.subtotal;

    if (!changed || storedLineCount === 0) return;

    const rafId = window.requestAnimationFrame(() => setIsBumping(true));
    const timerId = window.setTimeout(() => setIsBumping(false), 220);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [storedLineCount, itemCount, totals.subtotal]);

  if (storedLineCount === 0) {
    return null;
  }

  return (
    <div
      className="border-t border-line bg-brand px-4 py-2.5 text-white lg:hidden"
      role="region"
      aria-label="Ringkasan keranjang"
    >
      <div className="mx-auto flex max-w-[640px] items-center justify-between gap-3">
        <div
          aria-live="polite"
          className="flex min-w-0 items-center gap-2.5 text-[14px] font-bold"
        >
          <span
            className={[
              'grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-white/15',
              isBumping ? 'animate-cart-bump' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <ShoppingCart className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="truncate tabular-nums">
            {itemCount} barang • {isLoading && totals.subtotal === 0 ? 'Memuat...' : formatRupiah(totals.subtotal)}
          </span>
        </div>

        <Link
          to="/keranjang"
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-[10px] bg-white px-4 text-[13px] font-bold text-brand transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Lihat Keranjang
        </Link>
      </div>
    </div>
  );
}
