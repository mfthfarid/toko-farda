import { useEffect } from 'react';
import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';

export type ErrorVariant = '404' | '404-product' | '404-order' | '403' | '500';

const ERROR_TITLES: Record<ErrorVariant, string> = {
  '404': 'Halaman Tidak Ditemukan — Toko Farda',
  '404-product': 'Produk Tidak Ditemukan — Toko Farda',
  '404-order': 'Pesanan Tidak Ditemukan — Toko Farda',
  '403': 'Akses Ditolak — Toko Farda',
  '500': 'Terjadi Kesalahan — Toko Farda',
};

interface ErrorPreset {
  code: string;
  title: string;
  description: string;
  primaryLabel: string;
  primaryTo: string;
  secondaryLabel?: string;
  secondaryTo?: string;
  isNotFound?: boolean;
}

const ERROR_PRESETS: Record<ErrorVariant, ErrorPreset> = {
  '404': {
    code: '404',
    title: 'Halaman Tidak Ditemukan',
    description: 'Alamat yang Anda buka tidak tersedia atau sudah dipindahkan.',
    primaryLabel: 'Ke Beranda',
    primaryTo: '/',
    secondaryLabel: 'Lihat Katalog',
    secondaryTo: '/katalog',
    isNotFound: true,
  },
  '404-product': {
    code: '404',
    title: 'Produk Tidak Ditemukan',
    description: 'Produk ini mungkin sudah tidak dijual.',
    primaryLabel: 'Lihat Katalog',
    primaryTo: '/katalog',
    isNotFound: true,
  },
  '404-order': {
    code: '404',
    title: 'Pesanan Tidak Ditemukan',
    description: 'Periksa kembali nomor pesanan Anda.',
    primaryLabel: 'Lihat Riwayat Pesanan',
    primaryTo: '/akun/pesanan',
    isNotFound: true,
  },
  '403': {
    code: '403',
    title: 'Akses Ditolak',
    description: 'Anda tidak punya izin untuk membuka halaman ini.',
    primaryLabel: 'Ke Beranda',
    primaryTo: '/',
  },
  '500': {
    code: '500',
    title: 'Terjadi Kesalahan',
    description: 'Maaf, ada yang tidak berjalan semestinya. Coba muat ulang halaman.',
    primaryLabel: 'Muat Ulang',
    primaryTo: '/',
    secondaryLabel: 'Ke Beranda',
    secondaryTo: '/',
  },
};

export interface ErrorPageProps {
  variant?: ErrorVariant;
}

export function ErrorPage({ variant = '404' }: ErrorPageProps) {
  const preset = ERROR_PRESETS[variant];
  const isServerReload = variant === '500';

  useEffect(() => {
    document.title = ERROR_TITLES[variant];
  }, [variant]);

  return (
    <section
      aria-labelledby="error-page-title"
      className="mx-auto flex min-h-[60vh] w-full max-w-[420px] flex-col items-center justify-center px-4 py-12 text-center"
    >
      {preset.isNotFound && <meta name="robots" content="noindex" />}
      <p className="text-[56px] leading-none font-extrabold tracking-tight text-brand">
        {preset.code}
      </p>
      <h1 id="error-page-title" className="mt-4 text-[20px] font-extrabold text-ink">
        {preset.title}
      </h1>
      <p className="mt-2 text-[14px] leading-6 text-mute">{preset.description}</p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {isServerReload ? (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-bold text-white transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {preset.primaryLabel}
          </button>
        ) : (
          <Link
            to={preset.primaryTo}
            className="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-brand px-5 text-[14px] font-bold text-white transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {preset.primaryLabel}
          </Link>
        )}

        {preset.secondaryLabel && preset.secondaryTo && (
          <Link
            to={preset.secondaryTo}
            className="inline-flex min-h-11 items-center justify-center rounded-[10px] border border-line bg-white px-5 text-[14px] font-bold text-brand transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {preset.secondaryLabel}
          </Link>
        )}
      </div>
    </section>
  );
}

export function RouteErrorFallback() {
  const error = useRouteError();

  let variant: ErrorVariant = '500';
  if (isRouteErrorResponse(error)) {
    if (error.status === 404) variant = '404';
    else if (error.status === 403) variant = '403';
  }

  return (
    <div className="flex min-h-screen flex-col bg-ground text-ink">
      <main className="flex flex-1 items-center justify-center px-4">
        <ErrorPage variant={variant} />
      </main>
    </div>
  );
}
