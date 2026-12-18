import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import {
  buildDesktopPages,
  buildMobilePages,
  clampPage,
  countTotalPages,
  type PageToken,
} from '../utils/pagination';

export interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPrefetchPage?: (page: number) => void;
}

interface NumberRowProps {
  tokens: PageToken[];
  current: number;
  onGo: (page: number) => void;
  onPrefetch?: (page: number) => void;
  className?: string;
}

/**
 * Baris angka halaman dengan sorotan aktif yang bergeser lewat `transform`
 * (200 ms, bagian 4.7). Posisi sorotan diukur dari tombol aktif agar tepat
 * untuk lebar angka berapa pun; lebar sorotan disetel langsung tanpa transisi
 * karena aturan animasi (8.2) hanya mengizinkan transisi transform/opacity.
 */
function NumberRow({
  tokens,
  current,
  onGo,
  onPrefetch,
  className = '',
}: NumberRowProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const highlightRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const position = () => {
      const list = listRef.current;
      const highlight = highlightRef.current;
      if (!list || !highlight) return;
      const active =
        list.querySelector<HTMLButtonElement>('[data-active="true"]');
      if (!active) {
        highlight.style.opacity = '0';
        return;
      }
      highlight.style.opacity = '1';
      highlight.style.width = `${active.offsetWidth}px`;
      highlight.style.transform = `translateX(${active.offsetLeft}px)`;
    };

    position();
    window.addEventListener('resize', position);
    return () => window.removeEventListener('resize', position);
  });

  return (
    <div
      ref={listRef}
      className={['relative items-center gap-1', className].join(' ')}
    >
      <span
        ref={highlightRef}
        aria-hidden="true"
        className="absolute inset-y-0 left-0 rounded-[10px] bg-brand transition-transform duration-200 ease-out"
        style={{ opacity: 0 }}
      />
      {tokens.map((token) => {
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

        const isActive = token === current;
        return (
          <button
            key={token}
            type="button"
            data-active={isActive || undefined}
            aria-label={`Halaman ${token}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onGo(token)}
            onMouseEnter={() => onPrefetch?.(token)}
            onFocus={() => onPrefetch?.(token)}
            className={[
              'relative grid h-11 min-w-11 place-items-center rounded-[10px] px-2 text-[14px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              isActive ? 'text-white' : 'text-mute hover:bg-white hover:text-ink',
            ].join(' ')}
          >
            {token}
          </button>
        );
      })}
    </div>
  );
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPrefetchPage,
}: PaginationProps) {
  const totalPages = countTotalPages(totalItems, pageSize);
  if (totalPages <= 1) return null;

  const safeCurrent = clampPage(currentPage, totalPages);
  const desktopTokens = buildDesktopPages(safeCurrent, totalPages);
  const mobileTokens: PageToken[] = buildMobilePages(safeCurrent, totalPages);

  const goTo = (page: number) => {
    const target = clampPage(page, totalPages);
    if (target !== safeCurrent) {
      onPageChange(target);
    }
  };

  return (
    <nav
      aria-label="Navigasi halaman"
      className="flex flex-col items-center gap-2 pt-2"
    >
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
        <NumberRow
          tokens={desktopTokens}
          current={safeCurrent}
          onGo={goTo}
          onPrefetch={onPrefetchPage}
          className="hidden sm:flex"
        />

        {/* Tampilan < 640px */}
        <NumberRow
          tokens={mobileTokens}
          current={safeCurrent}
          onGo={goTo}
          className="flex sm:hidden"
        />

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