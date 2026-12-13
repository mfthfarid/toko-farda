import type {
  Category,
  PaginatedResponse,
  Product,
  ProductListParams,
} from '../types/api';
import { apiFetch } from './client';

/**
 * Adapter mock hanya aktif di mode pengembangan (`import.meta.env.DEV`)
 * selama endpoint publik backend belum tersedia, dan dapat dimatikan via `VITE_USE_MOCK=false`.
 */
export function isDevMockEnabled(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_USE_MOCK !== 'false';
}

export async function fetchCategories(): Promise<{ items: Category[]; isMockData?: boolean }> {
  if (isDevMockEnabled()) {
    const { fetchCategoriesMock } = await import('./mockAdapter');
    return fetchCategoriesMock();
  }
  const items = await apiFetch<Category[]>('/categories');
  return { items };
}

export async function fetchProducts(
  params: ProductListParams = {},
): Promise<PaginatedResponse<Product>> {
  if (isDevMockEnabled()) {
    const { fetchProductsMock } = await import('./mockAdapter');
    return fetchProductsMock(params);
  }
  return apiFetch<PaginatedResponse<Product>>('/products', {
    params: {
      hal: params.hal,
      per_hal: params.perHal,
      kategori: params.kategori,
      q: params.q,
      urut: params.urut,
    },
  });
}

export async function fetchProductById(id: string): Promise<Product> {
  if (isDevMockEnabled()) {
    const { fetchProductByIdMock } = await import('./mockAdapter');
    const res = await fetchProductByIdMock(id);
    if (!res.item) {
      throw new Error('Produk tidak ditemukan');
    }
    return res.item;
  }
  return apiFetch<Product>(`/products/${encodeURIComponent(id)}`);
}
