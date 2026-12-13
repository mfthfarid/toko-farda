import type {
  Category,
  PaginatedResponse,
  Product,
  ProductListParams,
} from '../types/api';

/** Label penanda wajib untuk data tiruan di mode pengembangan. */
export const MOCK_DATA_LABEL = 'Data Contoh';

const MOCK_CATEGORIES: Category[] = [
  { id: 'sembako', nama: 'Sembako & Beras', jumlahProduk: 4 },
  { id: 'telur-daging', nama: 'Telur & Daging', jumlahProduk: 1 },
  { id: 'minyak-bumbu', nama: 'Minyak & Bumbu', jumlahProduk: 2 },
  { id: 'makanan-minuman', nama: 'Makanan & Minuman', jumlahProduk: 1 },
  { id: 'kebersihan', nama: 'Kebersihan', jumlahProduk: 0 },
];

const MOCK_PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    nama: 'Beras Setra Ramos Super',
    deskripsi: 'Beras pulen pilihan kemasan bersih untuk kebutuhan harian keluarga.',
    kategoriId: 'sembako',
    kategoriNama: 'Sembako & Beras',
    satuan: [
      { id: 'u-1a', label: '5 kg', harga: 68500, stok: 12, isBaseUnit: true },
      { id: 'u-1b', label: '10 kg', harga: 135000, stok: 6 },
    ],
  },
  {
    id: 'prod-2',
    nama: 'Telur Ayam Negeri Segar',
    deskripsi: 'Telur ayam negeri segar pilihan, ditimbang langsung per pesanan.',
    kategoriId: 'telur-daging',
    kategoriNama: 'Telur & Daging',
    satuan: [
      { id: 'u-2a', label: '1 kg', harga: 28000, stok: 20, isBaseUnit: true },
      { id: 'u-2b', label: '500 gr', harga: 14500, stok: 40 },
    ],
  },
  {
    id: 'prod-3',
    nama: 'Minyak Goreng Pouch 2 Liter',
    deskripsi: 'Minyak goreng kelapa sawit kemasan pouch 2 liter.',
    kategoriId: 'minyak-bumbu',
    kategoriNama: 'Minyak & Bumbu',
    satuan: [
      { id: 'u-3a', label: 'pouch', harga: 34000, stok: 3, isBaseUnit: true },
    ],
  },
  {
    id: 'prod-4',
    nama: 'Gula Pasir Putih 1 kg',
    deskripsi: 'Gula pasir kristal putih kemasan 1 kg.',
    kategoriId: 'sembako',
    kategoriNama: 'Sembako & Beras',
    satuan: [
      { id: 'u-4a', label: 'bks', harga: 17500, stok: 18, isBaseUnit: true },
    ],
  },
  {
    id: 'prod-5',
    nama: 'Tepung Terigu Serbaguna',
    deskripsi: 'Tepung terigu protein sedang untuk gorengan dan kue.',
    kategoriId: 'sembako',
    kategoriNama: 'Sembako & Beras',
    satuan: [
      { id: 'u-5a', label: '1 kg', harga: 12500, stok: 15, isBaseUnit: true },
      { id: 'u-5b', label: '500 gr', harga: 6500, stok: 0 },
    ],
  },
  {
    id: 'prod-6',
    nama: 'Garam Dapur Beryodium 250g',
    deskripsi: 'Garam meja halus beryodium kemasan 250 gram.',
    kategoriId: 'minyak-bumbu',
    kategoriNama: 'Minyak & Bumbu',
    satuan: [
      { id: 'u-6a', label: 'bks', harga: 3500, stok: 30, isBaseUnit: true },
    ],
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
    filtered = filtered.filter((p) => p.nama.toLowerCase().includes(keyword));
  }

  if (urut === 'termurah') {
    filtered.sort((a, b) => (a.satuan[0]?.harga ?? 0) - (b.satuan[0]?.harga ?? 0));
  } else if (urut === 'termahal') {
    filtered.sort((a, b) => (b.satuan[0]?.harga ?? 0) - (a.satuan[0]?.harga ?? 0));
  }

  const total = filtered.length;
  const safePerHal = Math.max(1, perHal);
  const totalPages = Math.max(1, Math.ceil(total / safePerHal));
  const safeHal = Math.min(Math.max(1, hal), totalPages);
  const start = (safeHal - 1) * safePerHal;

  return Promise.resolve({
    items: filtered.slice(start, start + safePerHal),
    total,
    isMockData: true,
  });
}

export function fetchProductByIdMock(
  id: string,
): Promise<{ item: Product | null; isMockData: true }> {
  const found = MOCK_PRODUCTS.find((p) => p.id === id) ?? null;
  return Promise.resolve({
    item: found,
    isMockData: true,
  });
}
