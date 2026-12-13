import { Search, ShoppingCart, User } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { formatRupiah } from '../../utils/currency';

const DESKTOP_NAV = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/katalog', label: 'Katalog', end: false },
  { to: '/cek-ongkir', label: 'Cek Ongkir', end: false },
];

export function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-3 px-4 py-3 sm:px-6 lg:h-[72px] lg:flex-row lg:items-center lg:gap-6 lg:px-10 lg:py-0">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-brand text-[18px] font-extrabold text-white">
              F
            </span>
            <span className="text-[18px] font-extrabold tracking-tight text-ink">
              Toko Farda
            </span>
          </Link>

          <Link
            to="/keranjang"
            aria-label="Keranjang belanja"
            className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-line bg-ground px-3 text-[13px] font-bold text-ink lg:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ShoppingCart className="h-5 w-5 text-brand" strokeWidth={1.9} aria-hidden="true" />
            <span>{formatRupiah(0)}</span>
            <span className="text-[12px] font-medium text-mute">• 0 barang</span>
          </Link>
        </div>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
          {DESKTOP_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [
                  'inline-flex min-h-11 items-center rounded-[10px] px-4 text-[14px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                  isActive
                    ? 'bg-brand-soft text-brand'
                    : 'text-mute hover:bg-ground hover:text-ink',
                ].join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <Link
          to="/katalog"
          aria-label="Cari produk di katalog"
          className="flex min-h-11 flex-1 items-center gap-2.5 rounded-[10px] border border-line bg-ground px-3.5 text-[14px] text-mute hover:border-brand/40 lg:max-w-[360px] lg:ml-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <Search className="h-4 w-4 shrink-0 text-mute" strokeWidth={2} aria-hidden="true" />
          <span className="truncate">Cari produk di Toko Farda...</span>
        </Link>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            to="/keranjang"
            aria-label="Keranjang belanja"
            className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-line bg-white px-3.5 text-[13px] font-bold text-ink hover:bg-ground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <ShoppingCart className="h-5 w-5 text-brand" strokeWidth={1.9} aria-hidden="true" />
            <span>{formatRupiah(0)}</span>
            <span className="text-[12px] font-medium text-mute">• 0 barang</span>
          </Link>

          <Link
            to="/masuk"
            className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-brand px-5 text-[13px] font-bold text-white transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <User className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span>Masuk</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
