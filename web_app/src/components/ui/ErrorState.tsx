import { AlertCircle, WifiOff } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  isNetworkError?: boolean;
  onRetry?: () => void;
}

export function ErrorState({
  title,
  message,
  isNetworkError = false,
  onRetry,
}: ErrorStateProps) {
  const displayTitle =
    title ?? (isNetworkError ? 'Tidak Ada Koneksi' : 'Gagal Memuat Data');
  const displayMessage =
    message ??
    (isNetworkError
      ? 'Periksa koneksi internet Anda lalu coba lagi.'
      : 'Terjadi gangguan saat mengambil data. Silakan coba lagi.');

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[12px] border border-line bg-white px-6 py-8 text-center"
    >
      <div className="mb-3 grid h-11 w-11 place-items-center rounded-[10px] bg-danger/10 text-danger">
        {isNetworkError ? (
          <WifiOff className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        ) : (
          <AlertCircle className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
        )}
      </div>
      <h2 className="text-[16px] font-bold text-ink">{displayTitle}</h2>
      <p className="mt-1 max-w-[340px] text-[13px] leading-5 text-mute">
        {displayMessage}
      </p>
      {onRetry && (
        <div className="mt-4">
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Coba Lagi
          </Button>
        </div>
      )}
    </div>
  );
}
