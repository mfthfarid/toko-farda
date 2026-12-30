import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useCartStore } from '../../stores/cartStore';
import { BottomNav } from './BottomNav';
import { CartBar } from './CartBar';
import { CatalogSearchProvider } from './CatalogSearchContext';
import { Header } from './Header';

function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat halaman" className="space-y-4 py-4">
      <div className="h-8 w-48 animate-pulse rounded-[10px] bg-line/70" />
      <div className="h-32 w-full animate-pulse rounded-[12px] bg-line/60" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="h-44 animate-pulse rounded-[12px] bg-line/60" />
        <div className="h-44 animate-pulse rounded-[12px] bg-line/60" />
        <div className="hidden h-44 animate-pulse rounded-[12px] bg-line/60 lg:block" />
        <div className="hidden h-44 animate-pulse rounded-[12px] bg-line/60 lg:block" />
      </div>
    </div>
  );
}

export function AppLayout() {
  const { pathname } = useLocation();
  const hasCartItems = useCartStore((state) => state.lines.length > 0);

  // Tab bar disembunyikan di alur masuk dan checkout (bagian 3).
  const hideBottomNav =
    pathname.startsWith('/masuk') || pathname.startsWith('/checkout');

  // Bar keranjang hanya tampil di mobile pada halaman belanja (bukan /keranjang,
  // bukan /produk/:id yang punya bar aksi sendiri, dan bukan alur masuk/checkout).
  const showCartBar =
    !hideBottomNav &&
    hasCartItems &&
    !pathname.startsWith('/keranjang') &&
    !pathname.startsWith('/produk/');

  return (
    <CatalogSearchProvider>
      <div className="flex min-h-screen flex-col bg-ground text-ink">
        <Header />
        <main
          className={[
            'mx-auto w-full max-w-[1280px] flex-1 px-4 py-5 sm:px-6 lg:px-10 lg:py-7',
            hideBottomNav
              ? 'pb-8'
              : showCartBar
                ? 'pb-36 lg:pb-10'
                : 'pb-20 lg:pb-10',
          ].join(' ')}
        >
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
        {!hideBottomNav && (
          <div className="fixed inset-x-0 bottom-0 z-20 lg:hidden">
            {showCartBar && <CartBar />}
            <BottomNav />
          </div>
        )}
      </div>
    </CatalogSearchProvider>
  );
}
