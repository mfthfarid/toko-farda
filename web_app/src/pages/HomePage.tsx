import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Package, Truck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchCategories, fetchProducts } from '../api/catalog';
import { ApiError } from '../api/client';
import { Banner } from '../components/Banner';
import { ProductCard } from '../components/ProductCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/ButtonLink';
import { Chip } from '../components/ui/Chip';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { Skeleton } from '../components/ui/Skeleton';
import { useCartStore } from '../stores/cartStore';

const HOME_GRID_SIZES =
  '(min-width: 1280px) 288px, (min-width: 1024px) calc((100vw - 128px) / 4), calc((100vw - 80px) / 3)';

export default function HomePage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('semua');
  const cartLines = useCartStore((state) => state.lines);
  const setItemQty = useCartStore((state) => state.setItemQty);

  const getCartQty = (productId: string, unitId: string): number =>
    cartLines.find((l) => l.productId === productId && l.unitId === unitId)
      ?.qty ?? 0;

  useEffect(() => {
    document.title = 'Toko Farda — Belanja Kebutuhan Harian';
  }, []);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const productsQuery = useQuery({
    queryKey: ['home-products', selectedCategory],
    queryFn: () =>
      fetchProducts({
        hal: 1,
        perHal: 8,
        kategori: selectedCategory === 'semua' ? undefined : selectedCategory,
        urut: 'terlaris',
      }),
  });

  const categories = (categoriesQuery.data?.items ?? []).filter(
    (cat) => cat.jumlahProduk > 0,
  );
  const products = productsQuery.data?.items ?? [];
  const isMockData = Boolean(
    productsQuery.data?.isMockData || categoriesQuery.data?.isMockData,
  );

  const catalogUrl =
    selectedCategory === 'semua'
      ? '/katalog'
      : `/katalog?kategori=${encodeURIComponent(selectedCategory)}`;

  return (
    <div className="space-y-6 lg:space-y-8">
      <Banner
        headingLevel={1}
        title="Sembako Lengkap, Diantar Cepat ke Rumah"
        subtitle="Pilih kebutuhan harian, lihat stok dan harga satuan terbaru, atau cek ongkir sebelum masuk."
        action={<ButtonLink to="/katalog">Mulai Belanja</ButtonLink>}
      />

      {/* Baris chip kategori */}
      <section aria-label="Kategori produk">
        {categoriesQuery.isLoading ? (
          <div className="flex gap-2 overflow-hidden">
            <Skeleton className="h-10 w-24 rounded-full" />
            <Skeleton className="h-10 w-36 rounded-full" />
            <Skeleton className="h-10 w-32 rounded-full" />
          </div>
        ) : (
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <Chip
              active={selectedCategory === 'semua'}
              onClick={() => setSelectedCategory('semua')}
            >
              Semua
            </Chip>
            {categories.map((cat) => (
              <Chip
                key={cat.id}
                active={selectedCategory === cat.id}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.nama}
              </Chip>
            ))}
          </div>
        )}
      </section>

      {/* Produk pilihan */}
      <section aria-labelledby="home-products-heading" className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="home-products-heading"
                className="text-[18px] font-extrabold text-ink sm:text-[22px]"
              >
                <span className="sm:hidden">Belanja cepat</span>
                <span className="hidden sm:inline">Belanja Kebutuhan Harian</span>
              </h2>
              {import.meta.env.DEV && isMockData && (
                <Badge variant="amber" dot>
                  Data Contoh
                </Badge>
              )}
            </div>
            <p className="mt-0.5 hidden text-[13px] text-mute sm:block">
              Pilihan praktis untuk rumah Anda
            </p>
          </div>

          <Link
            to={catalogUrl}
            className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-[10px] px-2 text-[13px] font-bold text-brand hover:bg-brand-soft/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span>Lihat semua</span>
            <ChevronRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>

        {productsQuery.isLoading ? (
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4">
            {Array.from({ length: 4 }, (_, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-[12px] border border-line bg-white p-3"
              >
                <Skeleton className="aspect-square w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
        ) : productsQuery.isError ? (
          <ErrorState
            isNetworkError={
              productsQuery.error instanceof ApiError &&
              productsQuery.error.isNetworkError
            }
            onRetry={() => productsQuery.refetch()}
          />
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Package className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />}
            title="Belum ada produk di kategori ini"
            description="Coba pilih kategori lain atau buka seluruh katalog."
            action={
              <Button variant="secondary" onClick={() => setSelectedCategory('semua')}>
                Tampilkan Semua
              </Button>
            }
          />
        ) : (
          <>
            {/* Mobile (< 640px): daftar baris "Belanja cepat" */}
            <div className="flex flex-col gap-3 sm:hidden">
              {products.slice(0, 6).map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="row"
                  to={`/produk/${product.id}`}
                  eager={index < 2}
                  getQuantity={(unitId) => getCartQty(product.id, unitId)}
                  onQuantityChange={(unitId, nextQty) => {
                    const unit = product.satuan.find((u) => u.id === unitId);
                    setItemQty(product.id, unitId, nextQty, unit?.stok);
                  }}
                />
              ))}
            </div>

            {/* Tablet & Desktop (>= 640px): grid 3-4 kolom */}
            <div className="hidden gap-4 sm:grid sm:grid-cols-3 lg:grid-cols-4">
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  variant="grid"
                  to={`/produk/${product.id}`}
                  eager={index < 2}
                  sizes={HOME_GRID_SIZES}
                  getQuantity={(unitId) => getCartQty(product.id, unitId)}
                  onQuantityChange={(unitId, nextQty) => {
                    const unit = product.satuan.find((u) => u.id === unitId);
                    setItemQty(product.id, unitId, nextQty, unit?.stok);
                  }}
                />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Kartu Cek Ongkir */}
      <section className="flex flex-col gap-4 rounded-[12px] border border-accent/40 bg-accent/10 p-4 sm:flex-row sm:items-center sm:px-6 sm:py-5">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] bg-accent text-white">
          <Truck className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        </div>
        <div className="flex-1">
          <h2 className="text-[15px] font-bold text-ink sm:text-[16px]">
            Hitung Perkiraan Ongkir
          </h2>
          <p className="mt-0.5 text-[13px] text-mute">
            Lihat perkiraan tarif ke area Anda tanpa masuk akun
          </p>
        </div>
        <ButtonLink to="/cek-ongkir" variant="secondary" className="shrink-0">
          Cek Ongkir
        </ButtonLink>
      </section>

      {/* Footer ringkas */}
      <footer className="flex flex-col gap-2 border-t border-line pt-5 text-[12px] text-mute sm:flex-row sm:items-center sm:justify-between">
        <p>
          <strong className="font-bold text-ink">Toko Farda</strong> • Belanja kebutuhan harian lebih praktis
        </p>
        <div className="flex items-center gap-5 font-bold">
          <Link to="/katalog" className="hover:text-ink">
            Katalog
          </Link>
          <Link to="/cek-ongkir" className="hover:text-ink">
            Cek Ongkir
          </Link>
        </div>
      </footer>
    </div>
  );
}
