import { createContext, useContext } from 'react';
import type { Product } from '../../types/api';

export interface CatalogSearchSnapshot {
  query: string;
  items: Product[];
  total: number;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  isNetworkError: boolean;
  refetch: () => void;
}

export interface CatalogSearchContextValue {
  snapshot: CatalogSearchSnapshot | null;
  setSnapshot: (next: CatalogSearchSnapshot | null) => void;
}

export const CatalogSearchContext = createContext<CatalogSearchContextValue | null>(null);

export function useCatalogSearchSnapshot(): CatalogSearchSnapshot | null {
  return useContext(CatalogSearchContext)?.snapshot ?? null;
}

export function useSetCatalogSearchSnapshot(): (next: CatalogSearchSnapshot | null) => void {
  const ctx = useContext(CatalogSearchContext);
  if (!ctx) {
    throw new Error('useSetCatalogSearchSnapshot harus dipakai di dalam CatalogSearchProvider');
  }
  return ctx.setSnapshot;
}
