import { useEffect, useState } from 'react';

/**
 * Mengembalikan nilai yang tertunda selama `delayMs` milidetik setelah
 * perubahan terakhir. Pembaruan berikutnya membatalkan timer sebelumnya.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timerId = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [value, delayMs]);

  return debounced;
}
