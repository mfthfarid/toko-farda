import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { CartLine } from '../types/api';
import { CART_STORAGE_KEY, sanitizeCartLines } from '../utils/cart';

export interface CartState {
  lines: CartLine[];
  addItem: (
    productId: string,
    unitId: string,
    qtyToAdd: number,
    maxStock: number,
  ) => number;
  setItemQty: (
    productId: string,
    unitId: string,
    nextQty: number,
    maxStock?: number,
  ) => void;
  removeItem: (productId: string, unitId: string) => void;
  clearCart: () => void;
}

const noopStorage: StateStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

function getSafeLocalStorage(): StateStorage {
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    return window.localStorage;
  }
  return noopStorage;
}

function clampQty(qty: number, maxStock?: number): number {
  const normalized = Math.floor(qty);
  if (!Number.isFinite(normalized) || normalized <= 0) return 0;
  if (maxStock !== undefined && Number.isFinite(maxStock)) {
    const cap = Math.max(0, Math.floor(maxStock));
    return Math.min(normalized, cap);
  }
  return normalized;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],

      addItem: (productId, unitId, qtyToAdd, maxStock) => {
        if (!productId || !unitId || qtyToAdd <= 0 || maxStock <= 0) {
          return 0;
        }
        const current = get().lines.find(
          (l) => l.productId === productId && l.unitId === unitId,
        );
        const currentQty = current?.qty ?? 0;
        const nextQty = clampQty(currentQty + qtyToAdd, maxStock);
        const added = Math.max(0, nextQty - currentQty);

        if (nextQty <= 0) {
          return 0;
        }

        set((state) => {
          const exists = state.lines.some(
            (l) => l.productId === productId && l.unitId === unitId,
          );
          if (exists) {
            return {
              lines: state.lines.map((l) =>
                l.productId === productId && l.unitId === unitId
                  ? { productId: l.productId, unitId: l.unitId, qty: nextQty }
                  : l,
              ),
            };
          }
          return {
            lines: [...state.lines, { productId, unitId, qty: nextQty }],
          };
        });

        return added;
      },

      setItemQty: (productId, unitId, nextQty, maxStock) => {
        const clamped = clampQty(nextQty, maxStock);
        set((state) => {
          if (clamped <= 0) {
            return {
              lines: state.lines.filter(
                (l) => !(l.productId === productId && l.unitId === unitId),
              ),
            };
          }
          const exists = state.lines.some(
            (l) => l.productId === productId && l.unitId === unitId,
          );
          if (exists) {
            return {
              lines: state.lines.map((l) =>
                l.productId === productId && l.unitId === unitId
                  ? { productId: l.productId, unitId: l.unitId, qty: clamped }
                  : l,
              ),
            };
          }
          return {
            lines: [...state.lines, { productId, unitId, qty: clamped }],
          };
        });
      },

      removeItem: (productId, unitId) => {
        set((state) => ({
          lines: state.lines.filter(
            (l) => !(l.productId === productId && l.unitId === unitId),
          ),
        }));
      },

      clearCart: () => set({ lines: [] }),
    }),
    {
      name: CART_STORAGE_KEY,
      storage: createJSONStorage(getSafeLocalStorage),
      // Hanya productId, unitId, dan qty yang disimpan (bagian 6 aturan 2).
      partialize: (state) => ({
        lines: state.lines.map(({ productId, unitId, qty }) => ({
          productId,
          unitId,
          qty,
        })),
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as { lines?: unknown } | undefined;
        return {
          ...currentState,
          lines: sanitizeCartLines(persisted?.lines),
        };
      },
    },
  ),
);
