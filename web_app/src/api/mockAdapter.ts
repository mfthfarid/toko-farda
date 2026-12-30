import type {
  Category,
  PaginatedResponse,
  Product,
  ProductListParams,
} from '../types/api';
import { ApiError } from './client';

/** Label penanda wajib untuk data tiruan di mode pengembangan. */
export const MOCK_DATA_LABEL = 'Data Contoh';

const BASE_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    nama: 'Beras Setra Ramos Super',
    deskripsi: 'Beras pulen pilihan kemasan bersih untuk kebutuhan harian keluarga.',
    kategoriId: 'sembako',
    kategoriNama: 'Sembako & Beras',
    satuan: [
      { id: 'u-1a', label: '5 kg', harga: 68500, stok: 12, menipis: false, isBaseUnit: true },
      { id: 'u-1b', label: '10 kg', harga: 135000, stok: 6, menipis: false, isBaseUnit: false },
    ],
  },
  {
    id: 'prod-2',
    nama: 'Telur Ayam Negeri Segar',
    deskripsi: 'Telur ayam negeri segar pilihan, ditimbang langsung per pesanan.',
    kategoriId: 'telur-daging',
    kategoriNama: 'Telur & Daging',
    satuan: [
      { id: 'u-2a', label: '1 kg', harga: 28000, stok: 20, menipis: false, isBaseUnit: true },
      { id: 'u-2b', label: '500 gr', harga: 14500, stok: 40, menipis: false, isBaseUnit: false },
    ],
  },
  {
    id: 'prod-3',
    nama: 'Minyak Goreng Pouch 2 Liter',
    deskripsi: 'Minyak goreng kelapa sawit kemasan pouch 2 liter.',
    kategoriId: 'minyak-bumbu',
    kategoriNama: 'Minyak & Bumbu',
    satuan: [{ id: 'u-3a', label: 'pouch', harga: 34000, stok: 3, menipis: true, isBaseUnit: true }],
  },
  {
    id: 'prod-4',
    nama: 'Gula Pasir Putih 1 kg',
    deskripsi: 'Gula pasir kristal putih kemasan 1 kg.',
    kategoriId: 'sembako',
    kategoriNama: 'Sembako & Beras',
    satuan: [{ id: 'u-4a', label: 'bks', harga: 17500, stok: 18, menipis: false, isBaseUnit: true }],
  },
  {
    id: 'prod-5',
    nama: 'Tepung Terigu Serbaguna',
    deskripsi: 'Tepung terigu protein sedang untuk gorengan dan kue.',
    kategoriId: 'sembako',
    kategoriNama: 'Sembako & Beras',
    satuan: [
      { id: 'u-5a', label: '1 kg', harga: 12500, stok: 15, menipis: false, isBaseUnit: true },
      { id: 'u-5b', label: '500 gr', harga: 6500, stok: 0, menipis: false, isBaseUnit: false },
    ],
  },
  {
    id: 'prod-6',
    nama: 'Garam Dapur Beryodium 250g',
    deskripsi: 'Garam meja halus beryodium kemasan 250 gram.',
    kategoriId: 'minyak-bumbu',
    kategoriNama: 'Minyak & Bumbu',
    satuan: [{ id: 'u-6a', label: 'bks', harga: 3500, stok: 30, menipis: false, isBaseUnit: true }],
  },
  {
    id: 'prod-7',
    nama: 'Kecap Manis Botol 520ml',
    deskripsi: 'Kecap manis kedelai hitam kemasan botol.',
    kategoriId: 'minyak-bumbu',
    kategoriNama: 'Minyak & Bumbu',
    satuan: [{ id: 'u-7a', label: 'btl', harga: 21000, stok: 14, menipis: false, isBaseUnit: true }],
  },
  {
    id: 'prod-8',
    nama: 'Mie Instan Goreng',
    deskripsi: 'Mie instan goreng kemasan satuan dan dus.',
    kategoriId: 'makanan-minuman',
    kategoriNama: 'Makanan & Minuman',
    satuan: [
      { id: 'u-8a', label: 'bks', harga: 3200, stok: 48, menipis: false, isBaseUnit: true },
      { id: 'u-8b', label: '1 dus', harga: 118000, stok: 4, menipis: true, isBaseUnit: false },
    ],
  },
  {
    id: 'prod-9',
    nama: 'Sabun Cuci Piring Jeruk Nipis 750ml',
    deskripsi: 'Cairan pencuci piring konsentrat aroma jeruk nipis.',
    kategoriId: 'kebersihan',
    kategoriNama: 'Kebersihan',
    satuan: [{ id: 'u-9a', label: 'pouch', harga: 14500, stok: 11, menipis: false, isBaseUnit: true }],
  },
  {
    id: 'prod-10',
    nama: 'Detergen Bubuk 800g',
    deskripsi: 'Detergen bubuk wangi segar untuk cuci manual dan mesin.',
    kategoriId: 'kebersihan',
    kategoriNama: 'Kebersihan',
    satuan: [{ id: 'u-10a', label: 'bks', harga: 19500, stok: 0, menipis: false, isBaseUnit: true }],
  },
];

// Gandakan contoh untuk menguji pagination (> 24 produk) di mode pengembangan.
const MOCK_PRODUCTS: Product[] = [
  ...BASE_PRODUCTS,
  ...Array.from({ length: 18 }, (_, index): Product => {
    const template = BASE_PRODUCTS[index % BASE_PRODUCTS.length]!;
    const num = index + 11;
    return {
      ...template,
      id: `prod-${num}`,
      nama: `${template.nama} #${num}`,
      satuan: template.satuan.map((u, uIdx) => ({
        ...u,
        id: `u-${num}-${uIdx}`,
      })),
    };
  }),
];

const MOCK_CATEGORIES: Category[] = [
  {
    id: 'sembako',
    nama: 'Sembako & Beras',
    jumlahProduk: MOCK_PRODUCTS.filter((p) => p.kategoriId === 'sembako').length,
  },
  {
    id: 'telur-daging',
    nama: 'Telur & Daging',
    jumlahProduk: MOCK_PRODUCTS.filter((p) => p.kategoriId === 'telur-daging').length,
  },
  {
    id: 'minyak-bumbu',
    nama: 'Minyak & Bumbu',
    jumlahProduk: MOCK_PRODUCTS.filter((p) => p.kategoriId === 'minyak-bumbu').length,
  },
  {
    id: 'makanan-minuman',
    nama: 'Makanan & Minuman',
    jumlahProduk: MOCK_PRODUCTS.filter((p) => p.kategoriId === 'makanan-minuman').length,
  },
  {
    id: 'kebersihan',
    nama: 'Kebersihan',
    jumlahProduk: MOCK_PRODUCTS.filter((p) => p.kategoriId === 'kebersihan').length,
  },
];

export function fetchCategoriesMock(): Promise<{ items: Category[]; isMockData: true }> {
  return Promise.resolve({
    items: MOCK_CATEGORIES,
    isMockData: true,
  });
}

export function fetchProductsMock(
  params: ProductListParams = {},
): Promise<PaginatedResponse<Product>> {
  const { hal = 1, perHal = 24, kategori, q, urut = 'terlaris' } = params;

  let filtered = [...MOCK_PRODUCTS];

  if (kategori && kategori !== 'semua') {
    filtered = filtered.filter((p) => p.kategoriId === kategori);
  }

  if (q && q.trim() !== '') {
    const keyword = q.trim().toLowerCase();
    filtered = filtered.filter((p) => {
      const lower = p.nama.toLowerCase();
      return lower.startsWith(keyword) || lower.includes(` ${keyword}`);
    });
  }

  if (urut === 'termurah') {
    filtered.sort((a, b) => (a.satuan[0]?.harga ?? 0) - (b.satuan[0]?.harga ?? 0));
  } else if (urut === 'termahal') {
    filtered.sort((a, b) => (b.satuan[0]?.harga ?? 0) - (a.satuan[0]?.harga ?? 0));
  } else if (urut === 'terbaru') {
    filtered.reverse();
  }

  const total = filtered.length;
  const safePerHal = Math.max(1, perHal);
  // Hanya batas bawah yang dibersihkan; halaman di atas total sengaja
  // menghasilkan items kosong dengan total yang benar, meniru perilaku
  // endpoint publik backend (bagian 4.7).
  const safeHal = Math.max(1, hal);
  const start = (safeHal - 1) * safePerHal;

  return Promise.resolve({
    items: filtered.slice(start, start + safePerHal),
    total,
    isMockData: true,
  });
}

export function fetchProductByIdMock(
  id: string,
): Promise<{ item: Product; isMockData: true }> {
  const found = MOCK_PRODUCTS.find((p) => p.id === id);
  if (!found) {
    return Promise.reject(new ApiError('Produk tidak ditemukan.', 404));
  }
  return Promise.resolve({
    item: found,
    isMockData: true,
  });
}
