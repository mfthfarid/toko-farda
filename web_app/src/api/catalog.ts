import type {
  Category,
  PaginatedResponse,
  Product,
  ProductListParams,
} from '../types/api';
import { apiFetch } from './client';

// Adapter mock hanya aktif di mode pengembangan bila `VITE_USE_MOCK !== 'false'`.
// Kondisi `import.meta.env.DEV` ditulis langsung pada setiap percabangan (bukan
// lewat fungsi) agar dynamic import ikut terpotong dari build produksi.

export async function fetchCategories(): Promise<{ items: Category[]; isMockData?: boolean }> {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK !== 'false') {
    const { fetchCategoriesMock } = await import('./mockAdapter');
    return fetchCategoriesMock();
  }
  const items = await apiFetch<Category[]>('/public/categories');
  return { items };
}

export interface FetchRequestOptions {
  signal?: AbortSignal;
}

export async function fetchProducts(
  params: ProductListParams = {},
  options: FetchRequestOptions = {},
): Promise<PaginatedResponse<Product>> {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK !== 'false') {
    const { fetchProductsMock } = await import('./mockAdapter');
    return fetchProductsMock(params);
  }
  return apiFetch<PaginatedResponse<Product>>('/public/products', {
    signal: options.signal,
    params: {
      hal: params.hal,
      per_hal: params.perHal,
      kategori: params.kategori,
      q: params.q,
      urut: params.urut,
    },
  });
}

export async function fetchProductById(
  id: string,
): Promise<{ item: Product; isMockData?: boolean }> {
  if (import.meta.env.DEV && import.meta.env.VITE_USE_MOCK !== 'false') {
    const { fetchProductByIdMock } = await import('./mockAdapter');
    return fetchProductByIdMock(id);
  }
  const item = await apiFetch<Product>(`/public/products/${encodeURIComponent(id)}`);
  return { item };
}
