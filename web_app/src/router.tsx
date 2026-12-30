import { lazy, type ComponentType } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import { ErrorPage, RouteErrorFallback } from './components/ErrorPage';
import { AppLayout } from './components/layout/AppLayout';

function lazyPlaceholder(title: string): ComponentType {
  return lazy(() =>
    import('./pages/PlaceholderPage').then((mod) => ({
      default: function LazyRoute() {
        return <mod.default title={title} />;
      },
    })),
  );
}

const HomePage = lazy(() => import('./pages/HomePage'));
const CatalogPage = lazy(() => import('./pages/CatalogPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const ShippingCheckPage = lazyPlaceholder('Cek Ongkir');
const AuthPage = lazyPlaceholder('Masuk / Daftar');
const CheckoutAddressPage = lazyPlaceholder('Alamat Pengiriman');
const CheckoutConfirmPage = lazyPlaceholder('Konfirmasi Pesanan');
const OrderSuccessPage = lazyPlaceholder('Pesanan Berhasil');
const AccountPage = lazyPlaceholder('Akun Saya');
const OrderHistoryPage = lazyPlaceholder('Riwayat Pesanan');
const OrderDetailPage = lazyPlaceholder('Detail Pesanan');
const DevComponentsPage = import.meta.env.DEV
  ? lazy(() => import('./pages/DevComponentsPage'))
  : null;

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    errorElement: <RouteErrorFallback />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'katalog', element: <CatalogPage /> },
      { path: 'produk/:id', element: <ProductDetailPage /> },
      { path: 'keranjang', element: <CartPage /> },
      { path: 'cek-ongkir', element: <ShippingCheckPage /> },
      { path: 'masuk', element: <AuthPage /> },
      { path: 'checkout/alamat', element: <CheckoutAddressPage /> },
      { path: 'checkout/konfirmasi', element: <CheckoutConfirmPage /> },
      { path: 'pesanan/:id/berhasil', element: <OrderSuccessPage /> },
      { path: 'akun', element: <AccountPage /> },
      { path: 'akun/pesanan', element: <OrderHistoryPage /> },
      { path: 'akun/pesanan/:id', element: <OrderDetailPage /> },
      ...(DevComponentsPage
        ? [{ path: '_komponen', element: <DevComponentsPage /> }]
        : []),
      { path: '403', element: <ErrorPage variant="403" /> },
      { path: '*', element: <ErrorPage variant="404" /> },
    ],
  },
]);
