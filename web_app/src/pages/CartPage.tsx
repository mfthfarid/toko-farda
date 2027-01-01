import { AlertCircle, Package, ShoppingCart, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { OrderSummary } from '../components/OrderSummary';
import { QuantityStepper } from '../components/QuantityStepper';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/ButtonLink';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { useCartDetails } from '../hooks/useCartDetails';
import { useCartStore } from '../stores/cartStore';
import type { ResolvedCartItem } from '../utils/cart';
import { cldUrl } from '../utils/cloudinary';
import { formatRupiah } from '../utils/currency';

const CHECKOUT_LOGIN_URL = '/masuk?lanjut=/checkout/alamat';

function CartItemSkeleton({ onRemove }: { onRemove: () => void }) {
  return (
    <div className="flex gap-3 p-4" aria-busy="true" aria-label="Memuat produk di keranjang">
      <Skeleton className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" />
      <div className="flex-1 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <Skeleton className="h-4 w-2/3" />
          <button
            type="button"
            onClick={onRemove}
            aria-label="Hapus item dari keranjang"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] text-mute hover:bg-ground hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Trash2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        <Skeleton className="h-3.5 w-24" />
        <div className="flex items-center justify-between pt-1">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-10 w-28" />
        </div>
      </div>
    </div>
  );
}

function CartItemRow({
  item,
  adjustedNotice,
  onChangeQty,
  onRemove,
  onRetry,
}: {
  item: ResolvedCartItem;
  adjustedNotice?: { from: number; to: number };
  onChangeQty: (nextQty: number, maxStock?: number) => void;
  onRemove: () => void;
  onRetry: () => void;
}) {
  if (item.status === 'loading') {
    return <CartItemSkeleton onRemove={onRemove} />;
  }

  const productName = item.product?.nama ?? 'Produk tidak tersedia';
  const imageSource = item.product?.fotoThumbnailUrl ?? item.product?.fotoUrl;
  const imageUrl = cldUrl(imageSource, { w: 160 });
  const detailPath = `/produk/${item.line.productId}`;
  const isError = item.status === 'error';
  const isUnavailable = item.status === 'unavailable';
  const isOutOfStock = item.status === 'out_of_stock';
  const isStockReduced =
    item.status === 'stock_reduced' || Boolean(adjustedNotice && item.unit);
  const hasIssue = isError || isUnavailable || isOutOfStock || isStockReduced;

  return (
    <article
      className={[
        'flex gap-3 p-4',
        isUnavailable || isOutOfStock ? 'bg-ground/60' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Link
        to={detailPath}
        aria-label={productName}
        className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[10px] border border-line bg-brand-soft/60 sm:h-20 sm:w-20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={productName}
            width={80}
            height={80}
            loading="lazy"
            className={[
              'h-full w-full object-cover',
              isUnavailable || isOutOfStock ? 'opacity-50' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-brand/45">
            <Package className="h-6 w-6" strokeWidth={1.6} aria-hidden="true" />
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            {isUnavailable ? (
              <h2 className="text-[14px] font-bold leading-5 text-mute">
                {productName}
              </h2>
            ) : (
              <h2 className="line-clamp-2 text-[14px] font-bold leading-5 text-ink">
                <Link
                  to={detailPath}
                  className="hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  {productName}
                </Link>
              </h2>
            )}

            {item.unit && (
              <p className="text-[12px] text-mute">
                Varian: <strong className="font-bold text-ink">{item.unit.label}</strong>
              </p>
            )}

            {item.unit && item.effectiveQty > 1 && (
              <p className="text-[12px] text-mute tabular-nums">
                {formatRupiah(item.unit.harga)} × {item.effectiveQty}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onRemove}
            aria-label={`Hapus ${productName} dari keranjang`}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] text-mute transition-colors hover:bg-danger/10 hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Trash2 className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Penanda kondisi stok / ketersediaan */}
        {hasIssue && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {isStockReduced && item.unit && (
              <>
                <Badge variant="amber" dot>
                  Stok Berkurang
                </Badge>
                <p className="text-[12px] font-medium text-accent-ink">
                  {adjustedNotice
                    ? `Stok tersisa ${item.unit.stok} ${item.unit.label}. Jumlah otomatis dibatasi dari ${adjustedNotice.from} ke ${adjustedNotice.to}.`
                    : `Stok tersisa ${item.unit.stok} ${item.unit.label}. Jumlah otomatis dibatasi ke stok.`}
                </p>
              </>
            )}

            {isOutOfStock && (
              <>
                <Badge variant="muted">Stok Habis</Badge>
                <p className="text-[12px] font-medium text-mute">
                  Hapus dari keranjang untuk melanjutkan.
                </p>
              </>
            )}

            {isUnavailable && (
              <>
                <Badge variant="muted">Tidak Tersedia</Badge>
                <p className="text-[12px] font-medium text-danger">
                  Produk atau satuan ini tidak lagi dijual. Hapus untuk melanjutkan.
                </p>
              </>
            )}

            {isError && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[12px] font-bold text-danger">
                  <AlertCircle className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  Gagal memeriksa harga dan stok terbaru.
                </span>
                <button
                  type="button"
                  onClick={onRetry}
                  className="min-h-10 rounded-[8px] px-2 text-[12px] font-bold text-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Coba Lagi
                </button>
              </div>
            )}
          </div>
        )}

        {/* Harga baris & kontrol jumlah */}
        {!isUnavailable && !isError && item.unit && (
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <span
              className={[
                'text-[15px] font-extrabold tabular-nums',
                isOutOfStock ? 'text-mute line-through' : 'text-brand',
              ].join(' ')}
            >
              {formatRupiah(
                isOutOfStock ? item.unit.harga * item.line.qty : item.lineSubtotal,
              )}
            </span>

            <QuantityStepper
              value={item.line.qty}
              max={item.unit.stok}
              mode="cart"
              disabled={isOutOfStock}
              itemName={productName}
              onChange={(nextQty) => onChangeQty(nextQty, item.unit?.stok)}
            />
          </div>
        )}
      </div>
    </article>
  );
}

export default function CartPage() {
  const {
    items,
    storedLineCount,
    itemCount,
    totals,
    isLoading,
    isMockData,
    hasBlockingIssues,
    refetchAll,
    refetchProduct,
  } = useCartDetails();
  const setItemQty = useCartStore((state) => state.setItemQty);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const [confirmClear, setConfirmClear] = useState(false);
  const [autoAdjusted, setAutoAdjusted] = useState<
    Record<string, { from: number; to: number }>
  >({});

  useEffect(() => {
    document.title = 'Keranjang Belanja — Toko Farda';
  }, []);

  // Batasi otomatis jumlah di store ke stok terbaru bila stok berkurang,
  // sembari tetap menyimpan penanda agar pembeli melihat alasan penyesuaian.
  useEffect(() => {
    const reducedItems = items.filter(
      (item) =>
        item.status === 'stock_reduced' &&
        item.unit !== undefined &&
        item.unit.stok > 0 &&
        item.line.qty > item.unit.stok,
    );
    if (reducedItems.length === 0) return;

    const rafId = window.requestAnimationFrame(() => {
      setAutoAdjusted((prev) => {
        const next = { ...prev };
        for (const item of reducedItems) {
          next[item.key] = { from: item.line.qty, to: item.unit!.stok };
        }
        return next;
      });

      for (const item of reducedItems) {
        setItemQty(
          item.line.productId,
          item.line.unitId,
          item.unit!.stok,
          item.unit!.stok,
        );
      }
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [items, setItemQty]);

  if (storedLineCount === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-[20px] font-extrabold text-ink sm:text-[22px]">
          Keranjang Saya
        </h1>
        <EmptyState
          icon={<ShoppingCart className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />}
          title="Keranjang Anda masih kosong"
          description="Pilih kebutuhan harian dari katalog untuk mulai berbelanja di Toko Farda."
          action={<ButtonLink to="/katalog">Mulai Belanja</ButtonLink>}
        />
      </div>
    );
  }

  const canProceed = !isLoading && !hasBlockingIssues && itemCount > 0;
  const ctaLabel = `Lanjut ke Checkout (${formatRupiah(totals.subtotal)})`;

  return (
    <div className="space-y-4 pb-24 lg:space-y-6 lg:pb-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[20px] font-extrabold text-ink sm:text-[22px]">
            Keranjang Saya{' '}
            <span className="text-[15px] font-bold text-mute tabular-nums">
              ({itemCount} barang)
            </span>
          </h1>
          {import.meta.env.DEV && isMockData && (
            <Badge variant="amber" dot>
              Data Contoh
            </Badge>
          )}
        </div>

        {confirmClear ? (
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-medium text-mute">Kosongkan?</span>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                clearCart();
                setConfirmClear(false);
              }}
            >
              Ya, Hapus
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirmClear(false)}
            >
              Batal
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="min-h-10 rounded-[10px] px-2.5 text-[13px] font-bold text-danger hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Hapus Semua
          </button>
        )}
      </div>

      {hasBlockingIssues && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-accent/40 bg-accent/10 px-4 py-3 text-[13px] text-accent-ink"
        >
          <p className="font-bold">
            Ada item yang perlu disesuaikan atau dihapus sebelum melanjutkan checkout.
          </p>
          <Button size="sm" variant="secondary" onClick={refetchAll}>
            Periksa Ulang
          </Button>
        </div>
      )}

      <div className="mx-auto flex max-w-[640px] flex-col gap-5 lg:max-w-none lg:flex-row lg:items-start lg:gap-6">
        {/* Daftar item keranjang */}
        <section
          aria-label="Daftar barang di keranjang"
          className="min-w-0 flex-1 divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-white"
        >
          {items.map((item) => (
            <CartItemRow
              key={item.key}
              item={item}
              adjustedNotice={autoAdjusted[item.key]}
              onChangeQty={(nextQty, maxStock) => {
                setAutoAdjusted((prev) => {
                  if (!(item.key in prev)) return prev;
                  const next = { ...prev };
                  delete next[item.key];
                  return next;
                });
                setItemQty(item.line.productId, item.line.unitId, nextQty, maxStock);
              }}
              onRemove={() => {
                setAutoAdjusted((prev) => {
                  if (!(item.key in prev)) return prev;
                  const next = { ...prev };
                  delete next[item.key];
                  return next;
                });
                removeItem(item.line.productId, item.line.unitId);
              }}
              onRetry={() => refetchProduct(item.line.productId)}
            />
          ))}
        </section>

        {/* Ringkasan biaya (sticky di desktop) */}
        <aside className="space-y-3 lg:sticky lg:top-24 lg:w-[380px] lg:shrink-0">
          <OrderSummary
            itemCount={itemCount}
            subtotal={totals.subtotal}
            showShipping={false}
            total={totals.total}
            totalLabel="Subtotal Sementara"
            note="Ongkos kirim belum termasuk dan akan dihitung saat memilih pengiriman."
          />

          <div className="hidden lg:block">
            {canProceed ? (
              <ButtonLink to={CHECKOUT_LOGIN_URL} fullWidth>
                {ctaLabel}
              </ButtonLink>
            ) : (
              <Button fullWidth disabled>
                {isLoading ? 'Memeriksa keranjang...' : 'Periksa Item Terlebih Dahulu'}
              </Button>
            )}
          </div>
        </aside>
      </div>

      {/* Tombol lanjut menempel di atas tab bar pada mobile & tablet */}
      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 border-t border-line bg-white px-4 py-3 lg:hidden">
        <div className="mx-auto max-w-[640px]">
          {canProceed ? (
            <ButtonLink to={CHECKOUT_LOGIN_URL} fullWidth>
              {ctaLabel}
            </ButtonLink>
          ) : (
            <Button fullWidth disabled>
              {isLoading ? 'Memeriksa keranjang...' : 'Periksa Item Terlebih Dahulu'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
