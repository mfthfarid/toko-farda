export interface VisibleUnitsResult<T extends { id: string }> {
  visible: T[];
  hiddenCount: number;
}

export const DEFAULT_MAX_VISIBLE_UNITS = 3;

/**
 * Memilih subset satuan yang ditampilkan pada kartu produk tanpa mengubah urutan
 * dari server. Jika satuan bawaan berada di luar `max` pertama, tampilkan
 * `max - 1` satuan pertama diikuti satuan bawaan agar tetap terlihat.
 */
export function pickVisibleUnits<T extends { id: string }>(
  units: readonly T[],
  selectedId?: string,
  max: number = DEFAULT_MAX_VISIBLE_UNITS,
): VisibleUnitsResult<T> {
  if (max <= 0) {
    return { visible: [], hiddenCount: units.length };
  }

  if (units.length <= max) {
    return { visible: [...units], hiddenCount: 0 };
  }

  const selectedIndex = selectedId
    ? units.findIndex((unit) => unit.id === selectedId)
    : -1;

  const selectedUnit = selectedIndex >= max ? units[selectedIndex] : undefined;
  if (selectedUnit) {
    const visible = [...units.slice(0, max - 1), selectedUnit];
    return {
      visible,
      hiddenCount: units.length - visible.length,
    };
  }

  const visible = units.slice(0, max);
  return {
    visible,
    hiddenCount: units.length - visible.length,
  };
}
