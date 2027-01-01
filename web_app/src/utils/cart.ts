import type { CartLine, Product, ProductUnit } from '../types/api';
import type { PricedCartLine, Rupiah } from './currency';

export const CART_STORAGE_KEY = 'farda-cart';

export type CartItemStatus =
  | 'loading'
  | 'error'
  | 'unavailable'
  | 'out_of_stock'
  | 'stock_reduced'
  | 'ok';

export interface ResolvedCartItem {
  key: string;
  line: CartLine;
  status: CartItemStatus;
  product?: Product;
  unit?: ProductUnit;
  /** Jumlah yang dihitung ke subtotal (0 bila habis/tidak tersedia, dibatasi stok bila berkurang). */
  effectiveQty: number;
  lineSubtotal: Rupiah;
  isMockData: boolean;
  error?: unknown;
}

export function getCartLineKey(productId: string, unitId: string): string {
  return `${productId}::${unitId}`;
}

/** Validasi ringan untuk data yang dibaca ulang dari localStorage agar hanya menyimpan id & qty sah. */
export function sanitizeCartLines(raw: unknown): CartLine[] {
  if (!Array.isArray(raw)) return [];

  const merged = new Map<string, CartLine>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const productId = record.productId;
    const unitId = record.unitId;
    const qty = record.qty;

    if (typeof productId !== 'string' || !productId.trim()) continue;
    if (typeof unitId !== 'string' || !unitId.trim()) continue;
    if (typeof qty !== 'number' || !Number.isFinite(qty)) continue;

    const normalizedQty = Math.floor(qty);
    if (normalizedQty <= 0) continue;

    const key = getCartLineKey(productId, unitId);
    const existing = merged.get(key);
    if (existing) {
      existing.qty += normalizedQty;
    } else {
      merged.set(key, {
        productId,
        unitId,
        qty: normalizedQty,
      });
    }
  }

  return Array.from(merged.values());
}

export interface ProductQueryResult {
  isLoading: boolean;
  isError: boolean;
  error?: unknown;
  status?: number;
  product?: Product;
  isMockData?: boolean;
}

/** Memetakan baris keranjang ke data produk & satuan terbaru dari API. */
export function resolveCartItem(
  line: CartLine,
  query: ProductQueryResult | undefined,
): ResolvedCartItem {
  const key = getCartLineKey(line.productId, line.unitId);

  if (!query || query.isLoading) {
    return {
      key,
      line,
      status: 'loading',
      effectiveQty: 0,
      lineSubtotal: 0,
      isMockData: false,
    };
  }

  if (query.isError) {
    if (query.status === 404) {
      return {
        key,
        line,
        status: 'unavailable',
        effectiveQty: 0,
        lineSubtotal: 0,
        isMockData: false,
        error: query.error,
      };
    }
    return {
      key,
      line,
      status: 'error',
      effectiveQty: 0,
      lineSubtotal: 0,
      isMockData: false,
      error: query.error,
    };
  }

  const product = query.product;
  if (!product) {
    return {
      key,
      line,
      status: 'unavailable',
      effectiveQty: 0,
      lineSubtotal: 0,
      isMockData: Boolean(query.isMockData),
    };
  }

  const unit = product.satuan.find((u) => u.id === line.unitId);
  if (!unit) {
    return {
      key,
      line,
      status: 'unavailable',
      product,
      effectiveQty: 0,
      lineSubtotal: 0,
      isMockData: Boolean(query.isMockData),
    };
  }

  if (unit.stok <= 0) {
    return {
      key,
      line,
      status: 'out_of_stock',
      product,
      unit,
      effectiveQty: 0,
      lineSubtotal: 0,
      isMockData: Boolean(query.isMockData),
    };
  }

  if (line.qty > unit.stok) {
    return {
      key,
      line,
      status: 'stock_reduced',
      product,
      unit,
      effectiveQty: unit.stok,
      lineSubtotal: unit.harga * unit.stok,
      isMockData: Boolean(query.isMockData),
    };
  }

  return {
    key,
    line,
    status: 'ok',
    product,
    unit,
    effectiveQty: line.qty,
    lineSubtotal: unit.harga * line.qty,
    isMockData: Boolean(query.isMockData),
  };
}

export function toPricedCartLines(
  items: ReadonlyArray<ResolvedCartItem>,
): PricedCartLine[] {
  const priced: PricedCartLine[] = [];
  for (const item of items) {
    if (item.unit && item.effectiveQty > 0) {
      priced.push({ harga: item.unit.harga, qty: item.effectiveQty });
    }
  }
  return priced;
}

/**
 * Satu sumber hitungan "N barang" untuk Header, CartBar, dan OrderSummary:
 * - Selama masih ada item yang belum selesai dimuat, pakai jumlah baris tersimpan.
 * - Setelah termuat, hitung hanya baris yang ikut dalam subtotal (tidak termasuk
 *   item tidak tersedia, habis, atau gagal dimuat).
 */
export function countCartItems(
  items: ReadonlyArray<ResolvedCartItem>,
  storedLineCount: number,
): number {
  if (items.length === 0) return storedLineCount;
  if (items.some((item) => item.status === 'loading')) {
    return storedLineCount;
  }
  return items.filter(
    (item) => item.unit !== undefined && item.effectiveQty > 0,
  ).length;
}
