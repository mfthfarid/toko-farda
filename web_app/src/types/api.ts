import type { Rupiah } from '../utils/currency';

export interface Category {
  id: string;
  nama: string;
  jumlahProduk: number;
}

export interface ProductUnit {
  id: string;
  label: string;
  harga: Rupiah;
  stok: number;
  menipis: boolean;
  isBaseUnit: boolean;
}

export interface Product {
  id: string;
  nama: string;
  deskripsi?: string;
  fotoUrl?: string;
  fotoThumbnailUrl?: string;
  fotoDetailUrl?: string;
  kategoriId: string | null;
  kategoriNama: string | null;
  satuan: ProductUnit[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  /** Penanda khusus mode pengembangan bahwa data berasal dari adapter mock ("Data Contoh"). */
  isMockData?: boolean;
}

export type ProductSort = 'terlaris' | 'termurah' | 'termahal' | 'terbaru';

export interface ProductListParams {
  hal?: number;
  perHal?: number;
  kategori?: string;
  q?: string;
  urut?: ProductSort;
}

export interface CartLine {
  productId: string;
  unitId: string;
  qty: number;
}

export type FulfillmentMethod = 'antar' | 'ambil';

export type LokasiPembeli =
  | { jenis: 'wilayah'; wilayahId: string }
  | { jenis: 'titik'; lat: number; lng: number };

export interface OpsiPengiriman {
  id: string;
  nama: string;
  biaya: Rupiah;
  gratis?: boolean;
  keterangan?: string;
  estimasi?: string;
}

export interface PaymentMethod {
  id: string;
  nama: string;
  keterangan?: string;
  tersediaUntuk: FulfillmentMethod[];
}
