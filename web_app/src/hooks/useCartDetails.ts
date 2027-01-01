import { useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchProductById } from '../api/catalog';
import { ApiError } from '../api/client';
import { useCartStore } from '../stores/cartStore';
import {
  countCartItems,
  resolveCartItem,
  toPricedCartLines,
  type ProductQueryResult,
  type ResolvedCartItem,
} from '../utils/cart';
import { hitungTotal, type TotalBreakdown } from '../utils/currency';

export interface UseCartDetailsResult {
  items: ResolvedCartItem[];
  /** Jumlah baris produk tersimpan di keranjang (untuk cek kosong / tampilkan item bermasalah). */
  storedLineCount: number;
  /** Jumlah baris yang ikut dalam subtotal; selama memuat memakai `storedLineCount`. */
  itemCount: number;
  /** Ringkasan harga menggunakan `hitungTotal(pricedLines, 0)`. */
  totals: TotalBreakdown;
  isLoading: boolean;
  isMockData: boolean;
  hasError: boolean;
  hasBlockingIssues: boolean;
  refetchAll: () => void;
  refetchProduct: (productId: string) => void;
}

export function useCartDetails(): UseCartDetailsResult {
  const lines = useCartStore((state) => state.lines);

  const uniqueProductIds = useMemo(
    () => Array.from(new Set(lines.map((l) => l.productId))),
    [lines],
  );

  // Satu permintaan per produk unik lewat TanStack Query `useQueries`
  // agar nama, harga, dan stok selalu terbaru dari API publik.
  const queries = useQueries({
    queries: uniqueProductIds.map((productId) => ({
      queryKey: ['product-detail', productId],
      queryFn: () => fetchProductById(productId),
      staleTime: 0,
      refetchOnMount: 'always' as const,
      retry: (failureCount: number, error: unknown) => {
        if (error instanceof ApiError && error.status === 404) {
          return false;
        }
        return failureCount < 1;
      },
    })),
  });

  const queryMap = useMemo(() => {
    const map = new Map<string, ProductQueryResult>();
    uniqueProductIds.forEach((productId, idx) => {
      const q = queries[idx];
      if (!q) return;
      map.set(productId, {
        isLoading: q.isLoading,
        isError: q.isError,
        error: q.error,
        status: q.error instanceof ApiError ? q.error.status : undefined,
        product: q.data?.item,
        isMockData: q.data?.isMockData,
      });
    });
    return map;
  }, [uniqueProductIds, queries]);

  const items = useMemo(
    () => lines.map((line) => resolveCartItem(line, queryMap.get(line.productId))),
    [lines, queryMap],
  );

  const totals = useMemo(() => hitungTotal(toPricedCartLines(items), 0), [items]);
  const storedLineCount = lines.length;
  const itemCount = useMemo(
    () => countCartItems(items, storedLineCount),
    [items, storedLineCount],
  );

  const isLoading = items.some((item) => item.status === 'loading');
  const isMockData = items.some((item) => item.isMockData);
  const hasError = items.some((item) => item.status === 'error');
  const hasBlockingIssues = items.some(
    (item) =>
      item.status === 'error' ||
      item.status === 'unavailable' ||
      item.status === 'out_of_stock' ||
      item.status === 'stock_reduced',
  );

  const refetchAll = () => {
    for (const q of queries) {
      void q.refetch();
    }
  };

  const refetchProduct = (productId: string) => {
    const idx = uniqueProductIds.indexOf(productId);
    if (idx >= 0) {
      void queries[idx]?.refetch();
    }
  };

  return {
    items,
    storedLineCount,
    itemCount,
    totals,
    isLoading,
    isMockData,
    hasError,
    hasBlockingIssues,
    refetchAll,
    refetchProduct,
  };
}
