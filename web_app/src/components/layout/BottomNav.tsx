import { Home, LayoutGrid, ShoppingCart, User } from 'lucide-react';
import { NavLink } from 'react-router-dom';

const MOBILE_TABS = [
  { to: '/', label: 'Beranda', icon: Home, end: true },
  { to: '/katalog', label: 'Katalog', icon: LayoutGrid, end: false },
  { to: '/keranjang', label: 'Keranjang', icon: ShoppingCart, end: false },
  { to: '/akun', label: 'Akun', icon: User, end: false },
];

export function BottomNav() {
  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="mx-auto grid h-14 max-w-[640px] grid-cols-4">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center justify-center gap-0.5 text-[12px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand',
                  isActive ? 'text-brand' : 'text-mute',
                ].join(' ')
              }
            >
              <Icon className="h-5 w-5" strokeWidth={1.9} aria-hidden="true" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
