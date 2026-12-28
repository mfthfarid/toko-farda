import { describe, expect, it } from 'vitest';
import { pickVisibleUnits } from './units';

interface TestUnit {
  id: string;
  label: string;
  stok: number;
}

function makeUnits(count: number, stok = 10): TestUnit[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `u${idx + 1}`,
    label: `Satuan ${idx + 1}`,
    stok,
  }));
}

describe('pickVisibleUnits', () => {
  it('menampilkan semua satuan bila jumlah <= max', () => {
    const satu = makeUnits(1);
    expect(pickVisibleUnits(satu, 'u1', 3)).toEqual({
      visible: satu,
      hiddenCount: 0,
    });

    const tiga = makeUnits(3);
    expect(pickVisibleUnits(tiga, 'u2', 3)).toEqual({
      visible: tiga,
      hiddenCount: 0,
    });

    expect(pickVisibleUnits([], '', 3)).toEqual({
      visible: [],
      hiddenCount: 0,
    });
  });

  it('hanya menampilkan max pertama bila jumlah > max dan pilihan di dalam max', () => {
    const empat = makeUnits(4);
    expect(pickVisibleUnits(empat, 'u1', 3)).toEqual({
      visible: empat.slice(0, 3),
      hiddenCount: 1,
    });

    const sembilan = makeUnits(9);
    expect(pickVisibleUnits(sembilan, 'u3', 3)).toEqual({
      visible: sembilan.slice(0, 3),
      hiddenCount: 6,
    });
  });

  it('menjaga satuan bawaan di luar max tetap terlihat dengan urutan server terjaga', () => {
    const sembilan = makeUnits(9);
    const snapshot = [...sembilan];
    const result = pickVisibleUnits(sembilan, 'u6', 3);

    expect(result).toEqual({
      visible: [sembilan[0], sembilan[1], sembilan[5]],
      hiddenCount: 6,
    });
    expect(sembilan).toEqual(snapshot);

    const empat = makeUnits(4);
    expect(pickVisibleUnits(empat, 'u4', 3)).toEqual({
      visible: [empat[0], empat[1], empat[3]],
      hiddenCount: 1,
    });
  });

  it('menghitung jumlah tersembunyi dengan benar untuk berbagai nilai max', () => {
    const sembilan = makeUnits(9);
    const result = pickVisibleUnits(sembilan, 'u8', 3);

    expect(result.visible).toHaveLength(3);
    expect(result.hiddenCount).toBe(6);
    expect(result.visible.length + result.hiddenCount).toBe(sembilan.length);
  });

  it('tetap berfungsi saat semua satuan habis', () => {
    const habis = makeUnits(5, 0);
    expect(pickVisibleUnits(habis, 'u1', 3)).toEqual({
      visible: habis.slice(0, 3),
      hiddenCount: 2,
    });
    expect(pickVisibleUnits(habis, 'u5', 3)).toEqual({
      visible: [habis[0], habis[1], habis[4]],
      hiddenCount: 2,
    });
  });

  it('menampilkan max pertama bila selectedId kosong atau tidak ditemukan', () => {
    const empat = makeUnits(4);
    expect(pickVisibleUnits(empat, '', 3)).toEqual({
      visible: empat.slice(0, 3),
      hiddenCount: 1,
    });
    expect(pickVisibleUnits(empat, undefined, 3)).toEqual({
      visible: empat.slice(0, 3),
      hiddenCount: 1,
    });
    expect(pickVisibleUnits(empat, 'tidak-ada', 3)).toEqual({
      visible: empat.slice(0, 3),
      hiddenCount: 1,
    });
  });
});
