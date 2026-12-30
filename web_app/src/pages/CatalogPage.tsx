import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { PackageSearch, Search } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { fetchCategories, fetchProducts } from '../api/catalog';
import { ApiError } from '../api/client';
import { Pagination } from '../components/Pagination';
import { ProductCard } from '../components/ProductCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { Select } from '../components/ui/Select';
import { Skeleton } from '../components/ui/Skeleton';
import { useCartStore } from '../stores/cartStore';
import type { ProductSort } from '../types/api';
import {
  countTotalPages,
  parsePageParam,
  resolveCatalogListState,
  resolveOutOfRangePage,
} from '../utils/pagination';

const PAGE_SIZE = 24;
const CATALOG_GRID_SIZES =
  '(min-width: 1280px) 222px, (min-width: 1024px) calc((100vw - 368px) / 3), (min-width: 640px) calc((100vw - 72px) / 3), calc((100vw - 44px) / 2)';

const SORT_OPTIONS: Array<{ value: ProductSort; label: string }> = [
  { value: 'terlaris', label: 'Terlaris' },
  { value: 'termurah', label: 'Harga Terendah' },
  { value: 'termahal', label: 'Harga Tertinggi' },
  { value: 'terbaru', label: 'Terbaru' },
];

function parseSort(raw: string | null): ProductSort {
  if (raw === 'termurah' || raw === 'termahal' || raw === 'terbaru') {
    return raw;
  }
  return 'terlaris';
}

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 xl:gap-4">
      {Array.from({ length: 8 }, (_, idx) => (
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
  );
}

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const listTopRef = useRef<HTMLDivElement>(null);
  const cartLines = useCartStore((state) => state.lines);
  const setItemQty = useCartStore((state) => state.setItemQty);

  const getCartQty = (productId: string, unitId: string): number =>
    cartLines.find((l) => l.productId === productId && l.unitId === unitId)
      ?.qty ?? 0;

  const kategori = searchParams.get('kategori') ?? '';
  const q = searchParams.get('q') ?? '';
  const urut = parseSort(searchParams.get('urut'));
  const hal = parsePageParam(searchParams.get('hal'));

  const [searchInput, setSearchInput] = useState(q);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    document.title = 'Katalog Produk — Toko Farda';
  }, []);

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: fetchCategories,
  });

  const productsQuery = useQuery({
    queryKey: ['catalog-products', { hal, perHal: PAGE_SIZE, kategori, q, urut }],
    queryFn: () =>
      fetchProducts({
        hal,
        perHal: PAGE_SIZE,
        kategori: kategori || undefined,
        q: q || undefined,
        urut,
      }),
    placeholderData: keepPreviousData,
  });

  const categories = (categoriesQuery.data?.items ?? []).filter(
    (cat) => cat.jumlahProduk > 0,
  );
  const items = productsQuery.data?.items ?? [];
  const total = productsQuery.data?.total ?? 0;
  const totalPages = countTotalPages(total, PAGE_SIZE);
  const isMockData = Boolean(
    productsQuery.data?.isMockData || categoriesQuery.data?.isMockData,
  );

  // Koreksi halaman di luar rentang (bagian 4.7): respons berisi items kosong
  // dengan total > 0 berarti nomor halaman melebihi halaman terakhir; URL
  // diganti ke halaman terakhir tanpa menambah riwayat.
  const outOfRangePage = resolveOutOfRangePage({
    hal,
    itemCount: items.length,
    totalItems: total,
    pageSize: PAGE_SIZE,
  });

  const hasProductData =
    productsQuery.isSuccess && productsQuery.data !== undefined;

  const listState = resolveCatalogListState({
    isLoading: productsQuery.isLoading,
    isError: productsQuery.isError,
    isPlaceholderData: Boolean(productsQuery.isPlaceholderData),
    outOfRangePage,
    itemCount: items.length,
  });

  const navigate = useNavigate();

  useEffect(() => {
    if (outOfRangePage === null) return;
    const next = new URLSearchParams(searchParams);
    if (outOfRangePage <= 1) next.delete('hal');
    else next.set('hal', String(outOfRangePage));
    navigate({ search: next.toString() }, { replace: true });
  }, [outOfRangePage, searchParams, navigate]);

  // Prefetch halaman berikutnya saat idle (bagian 4.7)
  useEffect(() => {
    if (hal >= totalPages) return;
    const nextPage = hal + 1;
    const runPrefetch = () => {
      void queryClient.prefetchQuery({
        queryKey: ['catalog-products', { hal: nextPage, perHal: PAGE_SIZE, kategori, q, urut }],
        queryFn: () =>
          fetchProducts({
            hal: nextPage,
            perHal: PAGE_SIZE,
            kategori: kategori || undefined,
            q: q || undefined,
            urut,
          }),
      });
    };

    if (typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(runPrefetch, { timeout: 2000 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timeoutId = window.setTimeout(runPrefetch, 200);
    return () => window.clearTimeout(timeoutId);
  }, [hal, totalPages, kategori, q, urut, queryClient]);

  const updateParams = (updates: Record<string, string | undefined>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, val] of Object.entries(updates)) {
      if (!val) next.delete(key);
      else next.set(key, val);
    }
    setSearchParams(next);
  };

  const handleCategoryChange = (nextKat: string) => {
    updateParams({
      kategori: nextKat || undefined,
      hal: undefined,
    });
  };

  const handleSortChange = (nextUrut: ProductSort) => {
    updateParams({
      urut: nextUrut === 'terlaris' ? undefined : nextUrut,
      hal: undefined,
    });
  };

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    updateParams({
      q: searchInput.trim() || undefined,
      hal: undefined,
    });
  };

  const handlePageChange = (nextPage: number) => {
    updateParams({ hal: nextPage <= 1 ? undefined : String(nextPage) });
    listTopRef.current?.scrollIntoView({ block: 'start' });
  };

  const handlePrefetchPage = (page: number) => {
    void queryClient.prefetchQuery({
      queryKey: ['catalog-products', { hal: page, perHal: PAGE_SIZE, kategori, q, urut }],
      queryFn: () =>
        fetchProducts({
          hal: page,
          perHal: PAGE_SIZE,
          kategori: kategori || undefined,
          q: q || undefined,
          urut,
        }),
    });
  };

  const handleReset = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const activeCategoryName = categories.find((c) => c.id === kategori)?.nama;
  const hasFilter = Boolean(kategori || q);

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[20px] font-extrabold text-ink sm:text-[22px]">
            Katalog Produk
          </h1>
          {import.meta.env.DEV && isMockData && (
            <Badge variant="amber" dot>
              Data Contoh
            </Badge>
          )}
        </div>
        {hasProductData && (
          <p className="text-[13px] font-bold text-mute">
            {total} produk tersedia
          </p>
        )}
      </div>

      {/* Kontrol filter mobile & tablet (< 1024px) */}
      <div className="space-y-3 lg:hidden">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <label htmlFor="catalog-search-mobile" className="sr-only">
            Cari di katalog
          </label>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              id="catalog-search-mobile"
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari sembako, bumbu, camilan..."
              className="min-h-11 w-full rounded-[10px] border border-line bg-white pl-10 pr-3.5 text-[14px] font-medium text-ink placeholder:text-mute focus:border-brand focus:outline-none focus-visible:ring-3 focus-visible:ring-brand/15"
            />
          </div>
          <Button type="submit" size="md">
            Cari
          </Button>
        </form>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <Chip active={!kategori} onClick={() => handleCategoryChange('')}>
            Semua
          </Chip>
          {categories.map((cat) => (
            <Chip
              key={cat.id}
              active={kategori === cat.id}
              onClick={() => handleCategoryChange(cat.id)}
            >
              {cat.nama} ({cat.jumlahProduk})
            </Chip>
          ))}
        </div>

        <Select
          label="Urutkan"
          value={urut}
          onChange={(e) => handleSortChange(parseSort(e.target.value))}
          options={SORT_OPTIONS}
        />
      </div>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Sidebar desktop (240px) */}
        <aside
          aria-label="Filter katalog"
          className="hidden w-[240px] shrink-0 space-y-5 rounded-[12px] border border-line bg-white p-4 lg:block"
        >
          <div>
            <h2 className="mb-2.5 text-[14px] font-extrabold text-ink">Kategori</h2>
            <ul className="space-y-1">
              <li>
                <button
                  type="button"
                  onClick={() => handleCategoryChange('')}
                  aria-pressed={!kategori}
                  className={[
                    'flex min-h-10 w-full items-center justify-between rounded-[10px] px-3 text-left text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                    !kategori
                      ? 'bg-brand-soft font-bold text-brand'
                      : 'text-ink hover:bg-ground',
                  ].join(' ')}
                >
                  <span>Semua Produk</span>
                </button>
              </li>
              {categories.map((cat) => {
                const isActive = kategori === cat.id;
                return (
                  <li key={cat.id}>
                    <button
                      type="button"
                      onClick={() => handleCategoryChange(cat.id)}
                      aria-pressed={isActive}
                      className={[
                        'flex min-h-10 w-full items-center justify-between rounded-[10px] px-3 text-left text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                        isActive
                          ? 'bg-brand-soft font-bold text-brand'
                          : 'text-ink hover:bg-ground',
                      ].join(' ')}
                    >
                      <span className="truncate">{cat.nama}</span>
                      <span className="ml-2 text-[12px] text-mute">
                        {cat.jumlahProduk}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="border-t border-line pt-4">
            <Select
              label="Urutkan"
              value={urut}
              onChange={(e) => handleSortChange(parseSort(e.target.value))}
              options={SORT_OPTIONS}
            />
          </div>

          {hasFilter && (
            <Button variant="secondary" size="sm" fullWidth onClick={handleReset}>
              Reset Filter
            </Button>
          )}
        </aside>

        {/* Konten daftar produk */}
        <div ref={listTopRef} className="min-w-0 flex-1 scroll-mt-32 space-y-4 lg:scroll-mt-24">
          {hasFilter && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-brand-soft px-4 py-2.5 text-[13px]">
              <p className="text-ink">
                {activeCategoryName && (
                  <span>
                    Kategori: <strong>{activeCategoryName}</strong>{' '}
                  </span>
                )}
                {q && (
                  <span>
                    Pencarian: <strong>&ldquo;{q}&rdquo;</strong>{' '}
                  </span>
                )}
                {hasProductData && (
                  <span className="text-mute">({total} produk)</span>
                )}
              </p>
              <button
                type="button"
                onClick={handleReset}
                className="min-h-10 rounded-[8px] px-2 text-[13px] font-bold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Reset
              </button>
            </div>
          )}

          {listState === 'skeleton' ? (
            <ProductGridSkeleton />
          ) : listState === 'error' ? (
            <ErrorState
              isNetworkError={
                productsQuery.error instanceof ApiError &&
                productsQuery.error.isNetworkError
              }
              onRetry={() => productsQuery.refetch()}
            />
          ) : listState === 'empty' ? (
            <EmptyState
              icon={
                <PackageSearch className="h-6 w-6" strokeWidth={1.8} aria-hidden="true" />
              }
              title="Produk tidak ditemukan"
              description="Coba ubah kata kunci pencarian atau pilih kategori lain."
              action={
                <Button variant="secondary" onClick={handleReset}>
                  Lihat Semua Produk
                </Button>
              }
            />
          ) : (
            <>
              <div
                className={[
                  'grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 xl:gap-4',
                  productsQuery.isPlaceholderData ? 'opacity-70' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {items.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    variant="grid"
                    to={`/produk/${product.id}`}
                    eager={hal === 1 && index < 2}
                    sizes={CATALOG_GRID_SIZES}
                    getQuantity={(unitId) => getCartQty(product.id, unitId)}
                    onQuantityChange={(unitId, nextQty) => {
                      const unit = product.satuan.find((u) => u.id === unitId);
                      setItemQty(product.id, unitId, nextQty, unit?.stok);
                    }}
                  />
                ))}
              </div>

              <Pagination
                currentPage={hal}
                totalItems={total}
                pageSize={PAGE_SIZE}
                onPageChange={handlePageChange}
                onPrefetchPage={handlePrefetchPage}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
