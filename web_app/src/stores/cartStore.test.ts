import { beforeEach, describe, expect, it } from 'vitest';
import { useCartStore } from './cartStore';

describe('useCartStore', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it('menambah item dan membatasi jumlah sesuai stok', () => {
    const addedFirst = useCartStore.getState().addItem('p-1', 'u-1', 2, 3);
    expect(addedFirst).toBe(2);
    expect(useCartStore.getState().lines).toEqual([
      { productId: 'p-1', unitId: 'u-1', qty: 2 },
    ]);

    const addedSecond = useCartStore.getState().addItem('p-1', 'u-1', 5, 3);
    expect(addedSecond).toBe(1);
    expect(useCartStore.getState().lines).toEqual([
      { productId: 'p-1', unitId: 'u-1', qty: 3 },
    ]);
  });

  it('menggabungkan item dengan productId dan unitId yang sama', () => {
    useCartStore.getState().addItem('p-1', 'u-1', 2, 10);
    useCartStore.getState().addItem('p-1', 'u-1', 3, 10);
    expect(useCartStore.getState().lines).toEqual([
      { productId: 'p-1', unitId: 'u-1', qty: 5 },
    ]);
  });

  it('membatasi setItemQty ke maxStock', () => {
    useCartStore.getState().setItemQty('p-1', 'u-1', 9, 4);
    expect(useCartStore.getState().lines).toEqual([
      { productId: 'p-1', unitId: 'u-1', qty: 4 },
    ]);
  });

  it('mengubah jumlah dan menghapus item saat jumlah <= 0', () => {
    useCartStore.getState().setItemQty('p-1', 'u-1', 2, 5);
    expect(useCartStore.getState().lines).toEqual([
      { productId: 'p-1', unitId: 'u-1', qty: 2 },
    ]);

    useCartStore.getState().setItemQty('p-1', 'u-1', 0, 5);
    expect(useCartStore.getState().lines).toEqual([]);
  });

  it('membedakan baris berdasarkan productId dan unitId', () => {
    useCartStore.getState().setItemQty('p-1', 'u-1', 1, 5);
    useCartStore.getState().setItemQty('p-1', 'u-2', 2, 5);
    expect(useCartStore.getState().lines).toHaveLength(2);

    useCartStore.getState().removeItem('p-1', 'u-1');
    expect(useCartStore.getState().lines).toEqual([
      { productId: 'p-1', unitId: 'u-2', qty: 2 },
    ]);
  });

  it('clearCart mengosongkan semua baris', () => {
    useCartStore.getState().setItemQty('p-1', 'u-1', 1, 5);
    useCartStore.getState().setItemQty('p-2', 'u-1', 3, 5);
    useCartStore.getState().clearCart();
    expect(useCartStore.getState().lines).toEqual([]);
  });
});
