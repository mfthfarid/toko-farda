import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Package } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchProductById } from '../api/catalog';
import { ApiError } from '../api/client';
import { ErrorPage } from '../components/ErrorPage';
import { PriceText } from '../components/PriceText';
import { QuantityStepper } from '../components/QuantityStepper';
import { UnitPill } from '../components/UnitPill';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ErrorState } from '../components/ui/ErrorState';
import { Skeleton } from '../components/ui/Skeleton';
import { useCartStore } from '../stores/cartStore';
import type { Product } from '../types/api';
import { cldSrcSet, cldUrl } from '../utils/cloudinary';

export default function ProductDetailPage() {
  const { id = '' } = useParams();

  const productQuery = useQuery({
    queryKey: ['product-detail', id],
    queryFn: () => fetchProductById(id),
    enabled: Boolean(id),
  });

  const product = productQuery.data?.item;
  const isMockData = Boolean(productQuery.data?.isMockData);

  useEffect(() => {
    if (productQuery.isLoading) {
      document.title = 'Memuat Produk — Toko Farda';
    } else if (productQuery.isError) {
      const isNotFound =
        productQuery.error instanceof ApiError &&
        productQuery.error.status === 404;
      document.title = isNotFound
        ? 'Produk Tidak Ditemukan — Toko Farda'
        : 'Gagal Memuat Produk — Toko Farda';
    } else if (!product) {
      document.title = 'Produk Tidak Ditemukan — Toko Farda';
    }
  }, [productQuery.isLoading, productQuery.isError, productQuery.error, product]);

  if (productQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-64" />
        <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
          <Skeleton className="aspect-square w-full max-w-[520px]" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-11 w-full max-w-[320px]" />
          </div>
        </div>
      </div>
    );
  }

  if (productQuery.isError) {
    if (
      productQuery.error instanceof ApiError &&
      productQuery.error.status === 404
    ) {
      return <ErrorPage variant="404-product" />;
    }

    return (
      <ErrorState
        isNetworkError={
          productQuery.error instanceof ApiError &&
          productQuery.error.isNetworkError
        }
        onRetry={() => productQuery.refetch()}
      />
    );
  }

  if (!product) {
    return <ErrorPage variant="404-product" />;
  }

  return (
    <ProductDetailContent
      key={product.id}
      product={product}
      isMockData={isMockData}
    />
  );
}

/**
 * Komponen isi diberi `key` berupa id produk sehingga state pilihan satuan
 * dan jumlah terreset otomatis saat berpindah produk, tanpa setState di dalam
 * effect (menghindari render beruntun).
 */
function ProductDetailContent({
  product,
  isMockData,
}: {
  product: Product;
  isMockData: boolean;
}) {
  const [chosenUnitId, setChosenUnitId] = useState<string | null>(null);
  const [qty, setQty] = useState<number>(1);
  const [feedback, setFeedback] = useState<{
    type: 'added' | 'limit';
    message: string;
  } | null>(null);

  const cartLines = useCartStore((state) => state.lines);
  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => {
    document.title = `${product.nama} — Toko Farda`;
  }, [product.nama]);

  // Satuan efektif diturunkan saat render: pilihan pengguna bila ada,
  // selain itu satuan pertama yang masih berstok.
  const activeUnit =
    product.satuan.find((u) => u.id === chosenUnitId) ??
    product.satuan.find((u) => u.stok > 0) ??
    product.satuan[0];
  const allOutOfStock = product.satuan.every((u) => u.stok <= 0);
  const currentStock = activeUnit?.stok ?? 0;
  const isOutOfStock = allOutOfStock || currentStock <= 0;
  const isLowStock = !isOutOfStock && Boolean(activeUnit?.menipis);
  const existingCartQty = activeUnit
    ? (cartLines.find(
        (l) => l.productId === product.id && l.unitId === activeUnit.id,
      )?.qty ?? 0)
    : 0;
  const remainingStock = Math.max(0, currentStock - existingCartQty);
  const maxAddable = remainingStock > 0 ? remainingStock : 1;

  const handleAddToCart = () => {
    if (!activeUnit || isOutOfStock) return;
    if (remainingStock <= 0) {
      setFeedback({
        type: 'limit',
        message: `Jumlah di keranjang sudah mencapai batas stok (${currentStock} ${activeUnit.label}).`,
      });
      return;
    }
    const added = addItem(product.id, activeUnit.id, qty, currentStock);
    if (added > 0) {
      setFeedback({
        type: 'added',
        message: `${added} ${activeUnit.label} ditambahkan ke keranjang.`,
      });
      setQty(1);
    }
  };

  const imageSource = product.fotoDetailUrl ?? product.fotoUrl;
  const imageUrl = cldUrl(imageSource, { w: 720 });
  const imageSrcSet = cldSrcSet(imageSource, [360, 520, 720, 1040]);
  const imageSizes =
    '(min-width: 1024px) 520px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)';

  const stockText = isOutOfStock
    ? 'Stok habis'
    : isLowStock
      ? `Stok menipis: tersisa ${currentStock} ${activeUnit?.label ?? ''}`
      : `Stok tersedia: ${currentStock} ${activeUnit?.label ?? ''}`;

  return (
    <div className="space-y-5 pb-20 lg:pb-6">
      {/* Breadcrumb desktop (bagian 4.1) */}
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-[13px] font-bold text-mute lg:flex"
      >
        <Link to="/" className="hover:text-ink">
          Beranda
        </Link>
        <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        {product.kategoriId ? (
          <Link
            to={`/katalog?kategori=${encodeURIComponent(product.kategoriId)}`}
            className="hover:text-ink"
          >
            {product.kategoriNama ?? 'Katalog'}
          </Link>
        ) : (
          <span>Lainnya</span>
        )}
        <ChevronRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        <span className="truncate text-ink">{product.nama}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start lg:gap-10">
        {/* Gambar 1:1 */}
        <div className="w-full max-w-[520px] overflow-hidden rounded-[12px] border border-line bg-white">
          <div className="aspect-square w-full bg-brand-soft/60">
            {imageUrl ? (
              <img
                src={imageUrl}
                srcSet={imageSrcSet}
                sizes={imageSizes}
                alt={product.nama}
                width={520}
                height={520}
                loading="eager"
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center text-brand/45">
                <Package className="h-16 w-16" strokeWidth={1.5} aria-hidden="true" />
              </div>
            )}
          </div>
        </div>

        {/* Informasi produk */}
        <div className="space-y-4 rounded-[12px] border border-line bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info">{product.kategoriNama ?? 'Lainnya'}</Badge>
            {allOutOfStock ? (
              <Badge variant="muted">Stok Habis</Badge>
            ) : isLowStock ? (
              <Badge variant="amber" dot>
                Stok Menipis
              </Badge>
            ) : null}
            {import.meta.env.DEV && isMockData && (
              <Badge variant="amber" dot>
                Data Contoh
              </Badge>
            )}
          </div>

          <h1 className="text-[20px] font-extrabold leading-7 text-ink sm:text-[24px] sm:leading-8">
            {product.nama}
          </h1>

          {/* Pilihan satuan */}
          {product.satuan.length > 0 && (
            <div className="space-y-2">
              <p className="text-[13px] font-bold text-ink">Pilih Satuan</p>
              <div className="flex flex-wrap gap-2">
                {product.satuan.map((unit) => (
                  <UnitPill
                    key={unit.id}
                    label={unit.label}
                    selected={unit.id === activeUnit?.id}
                    outOfStock={unit.stok <= 0}
                    onClick={() => {
                      setChosenUnitId(unit.id);
                      setQty(1);
                      setFeedback(null);
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Harga & teks stok satuan terpilih */}
          <div className="space-y-1 border-t border-line pt-4">
            {activeUnit && (
              <PriceText
                amount={activeUnit.harga}
                unitSuffix={activeUnit.label}
                size="lg"
              />
            )}
            <p
              className={[
                'text-[13px] font-bold',
                isOutOfStock
                  ? 'text-danger'
                  : isLowStock
                    ? 'text-accent-ink'
                    : 'text-mute',
              ].join(' ')}
            >
              {stockText}
            </p>
          </div>

          {/* Deskripsi */}
          {product.deskripsi && (
            <div className="border-t border-line pt-4">
              <h2 className="text-[14px] font-bold text-ink">Deskripsi Produk</h2>
              <p className="mt-1.5 text-[14px] leading-6 text-mute">
                {product.deskripsi}
              </p>
            </div>
          )}

          {/* Aksi desktop (tidak menempel) */}
          <div className="hidden space-y-3 border-t border-line pt-4 lg:block">
            <div className="flex items-center gap-3">
              {allOutOfStock || isOutOfStock ? (
                <Button size="md" disabled fullWidth>
                  Stok Habis
                </Button>
              ) : (
                <>
                  <QuantityStepper
                    value={Math.min(qty, maxAddable)}
                    max={maxAddable}
                    mode="cart"
                    disabled={remainingStock <= 0}
                    itemName={product.nama}
                    onChange={(next) => {
                      setQty(next);
                      setFeedback(null);
                    }}
                  />
                  <Button
                    size="md"
                    className="flex-1"
                    disabled={remainingStock <= 0}
                    onClick={handleAddToCart}
                  >
                    {remainingStock <= 0
                      ? 'Maks. Stok di Keranjang'
                      : 'Tambah ke Keranjang'}
                  </Button>
                </>
              )}
            </div>
            {existingCartQty > 0 && (
              <p className="text-[13px] text-mute">
                Sudah ada{' '}
                <strong className="font-bold text-ink">
                  {existingCartQty} {activeUnit?.label}
                </strong>{' '}
                di keranjang.{' '}
                <Link
                  to="/keranjang"
                  className="font-bold text-brand hover:underline"
                >
                  Lihat Keranjang
                </Link>
              </p>
            )}
            {feedback && (
              <p
                role="status"
                aria-live="polite"
                className={[
                  'text-[13px] font-bold',
                  feedback.type === 'limit' ? 'text-accent-ink' : 'text-brand',
                ].join(' ')}
              >
                {feedback.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bar aksi menempel di bawah layar pada mobile/tablet (bagian 4.1) */}
      <div className="fixed inset-x-0 bottom-14 z-10 border-t border-line bg-white px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <div className="mx-auto max-w-[640px] space-y-2">
          {feedback && (
            <p
              role="status"
              aria-live="polite"
              className={[
                'text-center text-[12px] font-bold',
                feedback.type === 'limit' ? 'text-accent-ink' : 'text-brand',
              ].join(' ')}
            >
              {feedback.message}{' '}
              {feedback.type === 'added' && (
                <Link to="/keranjang" className="underline">
                  Lihat Keranjang
                </Link>
              )}
            </p>
          )}
          <div className="flex items-center gap-3">
            {allOutOfStock || isOutOfStock ? (
              <Button size="md" disabled fullWidth>
                Stok Habis
              </Button>
            ) : (
              <>
                <QuantityStepper
                  value={Math.min(qty, maxAddable)}
                  max={maxAddable}
                  mode="cart"
                  disabled={remainingStock <= 0}
                  itemName={product.nama}
                  onChange={(next) => {
                    setQty(next);
                    setFeedback(null);
                  }}
                />
                <Button
                  size="md"
                  className="flex-1"
                  disabled={remainingStock <= 0}
                  onClick={handleAddToCart}
                >
                  {remainingStock <= 0
                    ? 'Maks. Stok di Keranjang'
                    : 'Tambah ke Keranjang'}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
