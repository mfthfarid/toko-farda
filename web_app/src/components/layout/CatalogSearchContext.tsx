import { useCallback, useState, type ReactNode } from 'react';
import {
  CatalogSearchContext,
  type CatalogSearchSnapshot,
} from './useCatalogSearch';

export function CatalogSearchProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshotState] = useState<CatalogSearchSnapshot | null>(null);
  const setSnapshot = useCallback((next: CatalogSearchSnapshot | null) => {
    setSnapshotState(next);
  }, []);

  return (
    <CatalogSearchContext.Provider value={{ snapshot, setSnapshot }}>
      {children}
    </CatalogSearchContext.Provider>
  );
}
