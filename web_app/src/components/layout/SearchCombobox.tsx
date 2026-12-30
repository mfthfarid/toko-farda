import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Package, Search } from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { fetchProducts } from '../../api/catalog';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { cldUrl } from '../../utils/cloudinary';
import { formatRupiah } from '../../utils/currency';
import {
  SEARCH_DEBOUNCE_MS,
  SEARCH_DROPDOWN_LIMIT,
  SEARCH_MAX_LENGTH,
  buildCatalogSearchUrl,
  clampSearchInput,
  getDisplayUnit,
  highlightWordPrefix,
  isInstantSearchEligible,
  normalizeSearchQuery,
} from '../../utils/search';
import { Skeleton } from '../ui/Skeleton';
import { useCatalogSearchSnapshot } from './useCatalogSearch';

export interface SearchComboboxProps {
  onOpenChange?: (isOpen: boolean) => void;
}

function ProductThumb({ src }: { src?: string }) {
  const thumbUrl = cldUrl(src, { w: 80 });
  if (!thumbUrl) {
    return (
      <span
        className="grid h-10 w-10 shrink-0 place-items-center rounded-[8px] border border-line bg-ground text-mute"
        aria-hidden="true"
      >
        <Package className="h-4 w-4" strokeWidth={1.8} />
      </span>
    );
  }
  return (
    <img
      src={thumbUrl}
      alt=""
      width={40}
      height={40}
      loading="lazy"
      decoding="async"
      className="h-10 w-10 shrink-0 rounded-[8px] border border-line bg-ground object-cover"
    />
  );
}

export function SearchCombobox({ onOpenChange }: SearchComboboxProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const isOnCatalog = pathname === '/katalog';

  const containerRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isUserTypingRef = useRef(false);

  const listboxId = useId();
  const optionIdPrefix = useId();

  const [keyword, setKeyword] = useState(() => clampSearchInput(urlQuery));
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const debouncedRaw = useDebouncedValue(keyword, SEARCH_DEBOUNCE_MS);
  const [prevDebouncedRaw, setPrevDebouncedRaw] = useState(debouncedRaw);
  const debouncedQuery = normalizeSearchQuery(debouncedRaw);
  const currentNormalized = normalizeSearchQuery(keyword);
  const isCurrentEligible = isInstantSearchEligible(keyword);
  const isDebouncedEligible = isInstantSearchEligible(debouncedRaw);

  const catalogSnapshot = useCatalogSearchSnapshot();

  // Sinkronkan input saat URL berubah dari navigasi eksternal (mis. Reset / klik tautan).
  if (prevUrlQuery !== urlQuery) {
    setPrevUrlQuery(urlQuery);
    setKeyword(clampSearchInput(urlQuery));
    setActiveIndex(-1);
  }

  useEffect(() => {
    isUserTypingRef.current = false;
  }, [urlQuery]);

  // Reset indeks aktif setiap kali query tertunda berubah.
  if (prevDebouncedRaw !== debouncedRaw) {
    setPrevDebouncedRaw(debouncedRaw);
    setActiveIndex(-1);
  }

  // Pada /katalog, perbarui ?q= secara otomatis setelah jeda 250 ms dengan replace (tanpa menambah riwayat)
  // dan kembalikan hal ke 1.
  useEffect(() => {
    if (!isOnCatalog || !isUserTypingRef.current) return;
    if (debouncedQuery === normalizeSearchQuery(urlQuery)) return;

    const next = new URLSearchParams(searchParams);
    if (debouncedQuery) {
      next.set('q', debouncedQuery);
    } else {
      next.delete('q');
    }
    next.delete('hal');
    const searchStr = next.toString();
    navigate(
      { pathname: '/katalog', search: searchStr ? `?${searchStr}` : '' },
      { replace: true },
    );
  }, [isOnCatalog, debouncedQuery, urlQuery, searchParams, navigate]);

  const shouldShowDropdown = isOpen && isCurrentEligible;

  useEffect(() => {
    onOpenChange?.(shouldShowDropdown);
  }, [shouldShowDropdown, onOpenChange]);

  // Query khusus dropdown hanya dijalankan di luar /katalog agar tidak ada permintaan ganda.
  const searchQuery = useQuery({
    queryKey: ['instant-search', debouncedQuery],
    queryFn: ({ signal }) =>
      fetchProducts({ q: debouncedQuery, perHal: SEARCH_DROPDOWN_LIMIT }, { signal }),
    placeholderData: keepPreviousData,
    enabled: !isOnCatalog && isDebouncedEligible,
  });

  // Di /katalog, gunakan enam item pertama dari snapshot query katalog yang sama.
  const isCatalogSynced =
    isOnCatalog &&
    catalogSnapshot !== null &&
    normalizeSearchQuery(catalogSnapshot.query) === debouncedQuery;

  const isWaitingDebounce = currentNormalized !== debouncedQuery;
  const items = isOnCatalog
    ? isCatalogSynced
      ? catalogSnapshot.items.slice(0, SEARCH_DROPDOWN_LIMIT)
      : []
    : (searchQuery.data?.items ?? []).slice(0, SEARCH_DROPDOWN_LIMIT);

  const isLoading = isOnCatalog
    ? isWaitingDebounce || !isCatalogSynced || (catalogSnapshot?.isLoading ?? false)
    : (isWaitingDebounce && !searchQuery.data) || searchQuery.isLoading;

  const isError = isOnCatalog
    ? isCatalogSynced && Boolean(catalogSnapshot?.isError)
    : !isWaitingDebounce && searchQuery.isError;

  const isFetching = isOnCatalog
    ? isWaitingDebounce || !isCatalogSynced || Boolean(catalogSnapshot?.isFetching)
    : isWaitingDebounce || searchQuery.isFetching;

  const hasResultSet = !isLoading && !isError && items.length > 0;
  // Indeks terakhir selalu untuk baris "Lihat semua hasil untuk '<teks>'" saat ada hasil.
  const viewAllIndex = hasResultSet ? items.length : -1;
  const totalOptions = hasResultSet ? items.length + 1 : 0;

  // Tutup dropdown saat klik di luar combobox.
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [isOpen]);

  const closeDropdown = () => {
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const goToSearchPage = (rawText: string) => {
    closeDropdown();
    navigate(buildCatalogSearchUrl(rawText));
  };

  const goToProduct = (productId: string) => {
    closeDropdown();
    navigate(`/produk/${encodeURIComponent(productId)}`);
  };

  const handleRetry = () => {
    if (isOnCatalog) {
      catalogSnapshot?.refetch();
    } else {
      void searchQuery.refetch();
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (activeIndex >= 0 && activeIndex < items.length) {
      const selected = items[activeIndex];
      if (selected) {
        goToProduct(selected.id);
        return;
      }
    }
    goToSearchPage(keyword);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      if (shouldShowDropdown) {
        e.preventDefault();
        closeDropdown();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      if (!isCurrentEligible) return;
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (totalOptions > 0) {
        setActiveIndex((prev) => (prev + 1) % totalOptions);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      if (!shouldShowDropdown || totalOptions === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? totalOptions - 1 : prev - 1));
      return;
    }

    if (e.key === 'Enter' && shouldShowDropdown) {
      if (activeIndex >= 0 && activeIndex < items.length) {
        const selected = items[activeIndex];
        if (selected) {
          e.preventDefault();
          goToProduct(selected.id);
        }
      } else if (activeIndex === viewAllIndex && viewAllIndex >= 0) {
        e.preventDefault();
        goToSearchPage(keyword);
      }
    }
  };

  const activeOptionId =
    shouldShowDropdown && activeIndex >= 0
      ? activeIndex === viewAllIndex
        ? `${optionIdPrefix}-view-all`
        : `${optionIdPrefix}-item-${activeIndex}`
      : undefined;

  const displayQuery = isWaitingDebounce ? currentNormalized : debouncedQuery || currentNormalized;

  let liveMessage = '';
  if (shouldShowDropdown) {
    if (isLoading) {
      liveMessage = `Mencari produk untuk ${displayQuery}`;
    } else if (isError) {
      liveMessage = 'Tidak dapat memuat saran pencarian.';
    } else if (items.length === 0) {
      liveMessage = `Tidak ada produk untuk '${displayQuery}'`;
    } else {
      const totalShown = isOnCatalog && isCatalogSynced ? catalogSnapshot.total : (searchQuery.data?.total ?? items.length);
      liveMessage = `Menampilkan ${items.length} dari ${totalShown} hasil untuk '${displayQuery}'`;
    }
  }

  return (
    <form
      ref={containerRef}
      role="search"
      onSubmit={handleSubmit}
      className="relative w-full"
    >
      <label htmlFor="header-search-input" className="sr-only">
        Cari produk di Toko Farda
      </label>
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3.5 h-4 w-4 text-mute"
          strokeWidth={2}
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          id="header-search-input"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={shouldShowDropdown}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          maxLength={SEARCH_MAX_LENGTH}
          autoComplete="off"
          value={keyword}
          onFocus={() => {
            if (isCurrentEligible) setIsOpen(true);
          }}
          onChange={(e) => {
            isUserTypingRef.current = true;
            const nextValue = clampSearchInput(e.target.value);
            setKeyword(nextValue);
            setActiveIndex(-1);
            setIsOpen(isInstantSearchEligible(nextValue));
          }}
          onKeyDown={handleKeyDown}
          placeholder="Cari beras, minyak, telur..."
          className="min-h-11 w-full rounded-[10px] border border-line bg-ground pl-10 pr-3.5 text-[14px] font-medium text-ink placeholder:text-mute focus:border-brand focus:bg-white focus:outline-none focus-visible:ring-3 focus-visible:ring-brand/15"
        />
      </div>

      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </span>

      {shouldShowDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label="Rekomendasi produk"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 max-h-[min(60vh,380px)] overflow-y-auto rounded-[10px] border border-line bg-white shadow-sm"
        >
          {isLoading ? (
            <div className="space-y-1 p-2" aria-busy="true">
              {Array.from({ length: 3 }, (_, idx) => (
                <div
                  key={idx}
                  className="flex min-h-12 items-center gap-3 rounded-[8px] px-2.5 py-2"
                >
                  <Skeleton className="h-10 w-10 shrink-0 rounded-[8px]" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-start gap-2 px-3.5 py-3 text-[13px] text-ink">
              <p className="font-medium text-mute">
                Tidak dapat memuat saran pencarian.
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex min-h-10 items-center rounded-[10px] border border-line bg-white px-3 text-[13px] font-bold text-brand hover:bg-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Coba Lagi
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="px-3.5 py-4 text-center text-[13px] font-medium text-mute">
              Tidak ada produk untuk &lsquo;{displayQuery}&rsquo;
            </p>
          ) : (
            <div className={isFetching ? 'opacity-70' : undefined}>
              {items.map((product, index) => {
                const isActive = index === activeIndex;
                const displayUnit = getDisplayUnit(product);
                const nameParts = highlightWordPrefix(product.nama, displayQuery);
                return (
                  <div
                    key={product.id}
                    id={`${optionIdPrefix}-item-${index}`}
                    role="option"
                    aria-selected={isActive}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      goToProduct(product.id);
                    }}
                    className={[
                      'flex min-h-12 cursor-pointer items-center gap-3 border-b border-line/70 px-3 py-2 text-left transition-colors',
                      isActive ? 'bg-brand-soft' : 'bg-white hover:bg-ground',
                    ].join(' ')}
                  >
                    <ProductThumb src={product.fotoThumbnailUrl ?? product.fotoUrl} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-medium text-ink">
                        {nameParts.map((part, partIdx) =>
                          part.match ? (
                            <strong key={partIdx} className="font-extrabold text-ink">
                              {part.text}
                            </strong>
                          ) : (
                            <span key={partIdx}>{part.text}</span>
                          ),
                        )}
                      </p>
                      {displayUnit && (
                        <p className="text-[13px] font-bold text-brand tabular-nums">
                          {formatRupiah(displayUnit.harga)}
                          <span className="ml-1 text-[12px] font-medium text-mute">
                            / {displayUnit.label}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}

              <div
                id={`${optionIdPrefix}-view-all`}
                role="option"
                aria-selected={activeIndex === viewAllIndex}
                onMouseEnter={() => setActiveIndex(viewAllIndex)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  goToSearchPage(keyword);
                }}
                className={[
                  'flex min-h-11 cursor-pointer items-center gap-2 px-3 py-2.5 text-[13px] font-bold text-brand transition-colors',
                  activeIndex === viewAllIndex ? 'bg-brand-soft' : 'bg-white hover:bg-ground',
                ].join(' ')}
              >
                <Search className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
                <span className="truncate">
                  Lihat semua hasil untuk &lsquo;{displayQuery}&rsquo;
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
