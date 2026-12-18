import { describe, expect, it } from 'vitest';
import {
  buildDesktopPages,
  buildMobilePages,
  clampPage,
  countTotalPages,
  parsePageParam,
  resolveCatalogListState,
  resolveOutOfRangePage,
} from './pagination';

describe('parsePageParam', () => {
  it('mengembalikan 1 untuk nilai kosong atau tidak valid', () => {
    expect(parsePageParam(null)).toBe(1);
    expect(parsePageParam('')).toBe(1);
    expect(parsePageParam('abc')).toBe(1);
    expect(parsePageParam('0')).toBe(1);
    expect(parsePageParam('-2')).toBe(1);
    expect(parsePageParam('2.5')).toBe(1);
  });

  it('meloloskan nilai bulat positif', () => {
    expect(parsePageParam('1')).toBe(1);
    expect(parsePageParam('7')).toBe(7);
    expect(parsePageParam('60')).toBe(60);
  });
});

describe('countTotalPages', () => {
  it('minimal satu halaman walau daftar kosong', () => {
    expect(countTotalPages(0, 24)).toBe(1);
    expect(countTotalPages(24, 24)).toBe(1);
  });

  it('membulatkan ke atas', () => {
    expect(countTotalPages(25, 24)).toBe(2);
    expect(countTotalPages(1440, 24)).toBe(60);
  });
});

describe('clampPage', () => {
  it('membatasi nilai tidak valid menjadi 1', () => {
    expect(clampPage(0, 5)).toBe(1);
    expect(clampPage(-3, 5)).toBe(1);
    expect(clampPage(Number.NaN, 5)).toBe(1);
    expect(clampPage(2.5, 5)).toBe(1);
  });

  it('membatasi nilai melebihi total menjadi halaman terakhir', () => {
    expect(clampPage(99, 5)).toBe(5);
    expect(clampPage(60, 60)).toBe(60);
  });

  it('meloloskan nilai dalam rentang', () => {
    expect(clampPage(3, 5)).toBe(3);
    expect(clampPage(1, 1)).toBe(1);
  });
});

describe('buildDesktopPages', () => {
  it('menampilkan semua angka bila total <= 7 halaman', () => {
    expect(buildDesktopPages(1, 1)).toEqual([1]);
    expect(buildDesktopPages(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('membentuk jendela di tengah daftar', () => {
    expect(buildDesktopPages(7, 60)).toEqual([
      1,
      'ellipsis-left',
      6,
      7,
      8,
      'ellipsis-right',
      60,
    ]);
  });

  it('tanpa elipsis kiri saat di awal daftar', () => {
    expect(buildDesktopPages(1, 60)).toEqual([1, 2, 'ellipsis-right', 60]);
    expect(buildDesktopPages(2, 60)).toEqual([1, 2, 3, 'ellipsis-right', 60]);
  });

  it('tanpa elipsis kanan saat di akhir daftar', () => {
    expect(buildDesktopPages(60, 60)).toEqual([1, 'ellipsis-left', 59, 60]);
    expect(buildDesktopPages(59, 60)).toEqual([
      1,
      'ellipsis-left',
      58,
      59,
      60,
    ]);
  });
});

describe('buildMobilePages', () => {
  it('menampilkan semua angka bila total <= 3 halaman', () => {
    expect(buildMobilePages(1, 3)).toEqual([1, 2, 3]);
  });

  it('tiga halaman pertama saat di awal', () => {
    expect(buildMobilePages(1, 60)).toEqual([1, 2, 3]);
  });

  it('tiga halaman terakhir saat di ujung', () => {
    expect(buildMobilePages(60, 60)).toEqual([58, 59, 60]);
  });

  it('jendela di sekitar halaman aktif', () => {
    expect(buildMobilePages(7, 60)).toEqual([6, 7, 8]);
  });
});

describe('resolveOutOfRangePage', () => {
  it('mengembalikan halaman terakhir bila items kosong dan hal melebihi total', () => {
    expect(
      resolveOutOfRangePage({ hal: 99, itemCount: 0, totalItems: 28, pageSize: 24 }),
    ).toBe(2);
    expect(
      resolveOutOfRangePage({ hal: 61, itemCount: 0, totalItems: 1440, pageSize: 24 }),
    ).toBe(60);
  });

  it('null bila hasil memang kosong (total 0)', () => {
    expect(
      resolveOutOfRangePage({ hal: 3, itemCount: 0, totalItems: 0, pageSize: 24 }),
    ).toBeNull();
  });

  it('null bila items terisi', () => {
    expect(
      resolveOutOfRangePage({ hal: 2, itemCount: 4, totalItems: 28, pageSize: 24 }),
    ).toBeNull();
  });

  it('null bila hal masih dalam rentang walau items kosong', () => {
    expect(
      resolveOutOfRangePage({ hal: 2, itemCount: 0, totalItems: 28, pageSize: 24 }),
    ).toBeNull();
  });
});

describe('resolveCatalogListState', () => {
  const base = {
    isLoading: false,
    isError: false,
    isPlaceholderData: false,
    outOfRangePage: null,
    itemCount: 0,
  };

  it('skeleton saat memuat awal', () => {
    expect(resolveCatalogListState({ ...base, isLoading: true })).toBe('skeleton');
  });

  it('error saat permintaan gagal', () => {
    expect(resolveCatalogListState({ ...base, isError: true })).toBe('error');
  });

  it('skeleton saat halaman di luar rentang sedang dikoreksi', () => {
    expect(
      resolveCatalogListState({ ...base, outOfRangePage: 2 }),
    ).toBe('skeleton');
  });

  it('skeleton untuk items kosong yang masih placeholder (transisi koreksi)', () => {
    expect(
      resolveCatalogListState({
        ...base,
        isPlaceholderData: true,
        outOfRangePage: null,
        itemCount: 0,
      }),
    ).toBe('skeleton');
  });

  it('empty hanya untuk data final non-placeholder yang kosong', () => {
    expect(
      resolveCatalogListState({ ...base, isPlaceholderData: false, itemCount: 0 }),
    ).toBe('empty');
  });

  it('content saat data final berisi produk', () => {
    expect(
      resolveCatalogListState({ ...base, itemCount: 8 }),
    ).toBe('content');
  });
});