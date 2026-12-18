import { describe, expect, it } from 'vitest';
import { cldSrcSet, cldUrl } from './cloudinary';

const BASE =
  'https://res.cloudinary.com/demo/image/upload/v1234/toko/produk.jpg';

describe('cldUrl', () => {
  it('menyisipkan transformasi dengan lebar yang diminta', () => {
    expect(cldUrl(BASE, { w: 360 })).toBe(
      'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,w_360/v1234/toko/produk.jpg',
    );
  });

  it('mengembalikan undefined untuk URL kosong', () => {
    expect(cldUrl(null, { w: 360 })).toBeUndefined();
    expect(cldUrl(undefined, { w: 360 })).toBeUndefined();
    expect(cldUrl('', { w: 360 })).toBeUndefined();
  });

  it('mengembalikan URL apa adanya bila bukan URL Cloudinary', () => {
    expect(cldUrl('https://contoh.test/gambar.jpg', { w: 360 })).toBe(
      'https://contoh.test/gambar.jpg',
    );
  });
});

describe('cldSrcSet', () => {
  it('menghasilkan beberapa entri dengan deskriptor lebar berurutan', () => {
    expect(cldSrcSet(BASE, [480, 160, 360])).toBe(
      [
        'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,w_160/v1234/toko/produk.jpg 160w',
        'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,w_360/v1234/toko/produk.jpg 360w',
        'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,w_480/v1234/toko/produk.jpg 480w',
      ].join(', '),
    );
  });

  it('menghapus lebar duplikat dan membulatkan nilai', () => {
    expect(cldSrcSet(BASE, [360, 360.4, -20])).toBe(
      [
        'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,w_1/v1234/toko/produk.jpg 1w',
        'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_fill,w_360/v1234/toko/produk.jpg 360w',
      ].join(', '),
    );
  });

  it('mengembalikan undefined bila URL kosong atau daftar lebar kosong', () => {
    expect(cldSrcSet(null, [160, 360])).toBeUndefined();
    expect(cldSrcSet('', [160, 360])).toBeUndefined();
    expect(cldSrcSet(BASE, [])).toBeUndefined();
  });
});
