import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPrefetchPage?: (page: number) => void;
}

type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

function buildDesktopPages(current: number, totalPages: number): PageToken[] {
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

function buildMobilePages(current: number, totalPages: number): number[] {
  if (totalPages <= 3) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  if (current === 1) return [1, 2, 3];
  if (current === totalPages) return [totalPages - 2, totalPages - 1, totalPages];
  return [current - 1, current, current + 1];
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPrefetchPage,
}: PaginationProps) {
  const totalPages = Math.ceil(totalItems / Math.max(1, pageSize));
  if (totalPages <= 1) return null;

  const safeCurrent = Math.min(Math.max(1, currentPage), totalPages);
  const desktopTokens = buildDesktopPages(safeCurrent, totalPages);
  const mobilePages = buildMobilePages(safeCurrent, totalPages);

  const goTo = (page: number) => {
    const target = Math.min(Math.max(1, page), totalPages);
    if (target !== safeCurrent) {
      onPageChange(target);
    }
  };

  return (
    <nav aria-label="Navigasi halaman" className="flex flex-col items-center gap-2 pt-2">
      <p aria-live="polite" className="sr-only">
        Halaman {safeCurrent} dari {totalPages}
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safeCurrent <= 1}
          onClick={() => goTo(safeCurrent - 1)}
          aria-label="Halaman sebelumnya"
          className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-white text-ink transition-colors hover:bg-ground disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
        </button>

        {/* Tampilan >= 640px */}
        <div className="hidden items-center gap-1 sm:flex">
          {desktopTokens.map((token) => {
            if (typeof token !== 'number') {
              return (
                <span
                  key={token}
                  aria-hidden="true"
                  className="grid h-11 min-w-8 place-items-center text-[13px] font-semibold text-mute"
                >
                  …
                </span>
              );
            }

            const isActive = token === safeCurrent;
            return (
              <button
                key={token}
                type="button"
                aria-label={`Halaman ${token}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => goTo(token)}
                onMouseEnter={() => onPrefetchPage?.(token)}
                onFocus={() => onPrefetchPage?.(token)}
                className={[
                  'grid h-11 min-w-11 place-items-center rounded-[10px] px-2 text-[14px] font-bold transition-transform duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                  isActive
                    ? 'scale-100 bg-brand text-white'
                    : 'text-mute hover:bg-white hover:text-ink',
                ].join(' ')}
              >
                {token}
              </button>
            );
          })}
        </div>

        {/* Tampilan < 640px */}
        <div className="flex items-center gap-1 sm:hidden">
          {mobilePages.map((page) => {
            const isActive = page === safeCurrent;
            return (
              <button
                key={page}
                type="button"
                aria-label={`Halaman ${page}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => goTo(page)}
                className={[
                  'grid h-11 min-w-11 place-items-center rounded-[10px] px-2 text-[14px] font-bold transition-transform duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                  isActive
                    ? 'bg-brand text-white'
                    : 'text-mute hover:bg-white hover:text-ink',
                ].join(' ')}
              >
                {page}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={safeCurrent >= totalPages}
          onClick={() => goTo(safeCurrent + 1)}
          onMouseEnter={() => {
            if (safeCurrent < totalPages) onPrefetchPage?.(safeCurrent + 1);
          }}
          aria-label="Halaman berikutnya"
          className="grid h-11 w-11 place-items-center rounded-[10px] border border-line bg-white text-ink transition-colors hover:bg-ground disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <ChevronRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
        </button>
      </div>

      <p className="text-[12px] font-semibold text-mute sm:hidden">
        Halaman {safeCurrent} dari {totalPages}
      </p>
    </nav>
  );
}
