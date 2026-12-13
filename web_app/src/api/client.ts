export class ApiError extends Error {
  readonly status: number;
  readonly isNetworkError: boolean;

  constructor(message: string, status: number, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';

// Token autentikasi disimpan hanya di memori (tidak di localStorage) sesuai bagian 10.3/10.5.
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export interface ApiFetchOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>;
  params?: Record<string, string | number | undefined>;
}

function buildUrl(path: string, params?: Record<string, string | number | undefined>): string {
  const normalizedBase = API_BASE_URL.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${normalizedBase}${normalizedPath}`;

  if (!params) return url;
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value));
    }
  }
  const qs = searchParams.toString();
  return qs ? `${url}?${qs}` : url;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { params, headers = {}, ...rest } = options;
  const url = buildUrl(path, params);

  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  };

  if (rest.body && !(rest.body instanceof FormData) && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (inMemoryToken && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${inMemoryToken}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      headers: requestHeaders,
      credentials: 'include',
    });
  } catch {
    throw new ApiError('Tidak dapat terhubung ke server.', 0, true);
  }

  if (!response.ok) {
    let userMessage = 'Terjadi kesalahan saat memproses permintaan.';
    if (response.status === 401) {
      userMessage = 'Sesi Anda berakhir. Silakan masuk kembali.';
    } else if (response.status === 403) {
      userMessage = 'Anda tidak punya izin untuk membuka halaman ini.';
    } else if (response.status === 404) {
      userMessage = 'Data tidak ditemukan.';
    } else if (response.status === 429) {
      userMessage = 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.';
    }
    throw new ApiError(userMessage, response.status, false);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
