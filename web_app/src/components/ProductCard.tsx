import { Package } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../types/api';
import { cldSrcSet, cldUrl } from '../utils/cloudinary';
import { formatStokText } from '../utils/stock';
import { DEFAULT_MAX_VISIBLE_UNITS, pickVisibleUnits } from '../utils/units';
import { PriceText } from './PriceText';
import { QuantityStepper } from './QuantityStepper';
import { UnitPill } from './UnitPill';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';

export interface ProductCardProps {
  product: Product;
  variant?: 'grid' | 'row';
  quantity?: number;
  getQuantity?: (unitId: string) => number;
  selectedUnitId?: string;
  onSelectUnit?: (unitId: string) => void;
  onQuantityChange?: (unitId: string, nextQty: number) => void;
  to?: string;
  eager?: boolean;
  sizes?: string;
}

const GRID_WIDTHS = [160, 240, 360, 480, 640];
const ROW_WIDTHS = [80, 160, 240];
const DEFAULT_GRID_SIZES =
  '(min-width: 1280px) 288px, (min-width: 1024px) calc((100vw - 128px) / 4), (min-width: 640px) calc((100vw - 80px) / 3), calc((100vw - 44px) / 2)';

export function ProductCard({
  product,
  variant = 'grid',
  quantity,
  getQuantity,
  selectedUnitId,
  onSelectUnit,
  onQuantityChange,
  to,
  eager = false,
  sizes,
}: ProductCardProps) {
  const firstAvailable =
    product.satuan.find((u) => u.stok > 0) ?? product.satuan[0];
  // Himpunan pill yang terlihat dihitung sekali dari satuan bawaan agar
  // tampilan kartu tidak melompat saat pengguna berpindah pilihan satuan.
  const [defaultUnitId] = useState<string>(
    () => selectedUnitId ?? firstAvailable?.id ?? '',
  );
  const [internalUnitId, setInternalUnitId] = useState<string>(
    firstAvailable?.id ?? '',
  );

  const activeUnitId = selectedUnitId ?? internalUnitId;
  const activeUnit =
    product.satuan.find((u) => u.id === activeUnitId) ?? firstAvailable;

  const { visible: visibleUnits, hiddenCount } = useMemo(
    () =>
      pickVisibleUnits(
        product.satuan,
        defaultUnitId,
        DEFAULT_MAX_VISIBLE_UNITS,
      ),
    [product.satuan, defaultUnitId],
  );
  const detailPath = to ?? `/produk/${product.id}`;

  const allOutOfStock = product.satuan.every((u) => u.stok <= 0);
  const currentStock = activeUnit?.stok ?? 0;
  const isOutOfStock = allOutOfStock || currentStock <= 0;
  const isUnitOutOfStock = currentStock <= 0;
  const isLowStock = !isUnitOutOfStock && Boolean(activeUnit?.menipis);
  const currentQuantity = activeUnit
    ? (getQuantity ? getQuantity(activeUnit.id) : (quantity ?? 0))
    : 0;
  const stockLineEl = (
    <p
      className={[
        'min-h-4 text-[12px] leading-4 tabular-nums',
        isUnitOutOfStock
          ? 'font-bold text-danger'
          : isLowStock
            ? 'font-bold text-accent-ink'
            : 'font-medium text-mute',
      ].join(' ')}
    >
      {activeUnit ? formatStokText(activeUnit.stok) : ''}
    </p>
  );

  const handleSelectUnit = (unitId: string) => {
    setInternalUnitId(unitId);
    onSelectUnit?.(unitId);
  };

  const handleQtyChange = (nextQty: number) => {
    if (!activeUnit) return;
    onQuantityChange?.(activeUnit.id, nextQty);
  };

  const imageSource = product.fotoThumbnailUrl ?? product.fotoUrl;
  const imageUrl = cldUrl(imageSource, {
    w: variant === 'grid' ? 360 : 160,
  });
  const imageSrcSet = cldSrcSet(
    imageSource,
    variant === 'grid' ? GRID_WIDTHS : ROW_WIDTHS,
  );
  const imageSizes = sizes ?? (variant === 'grid' ? DEFAULT_GRID_SIZES : '80px');

  const stockBadge = allOutOfStock ? (
    <Badge variant="muted">Stok Habis</Badge>
  ) : isLowStock ? (
    <Badge variant="amber" dot>
      Stok Menipis
    </Badge>
  ) : null;

  const imageBox = (
    <div
      className={[
        'relative shrink-0 overflow-hidden rounded-[10px] bg-brand-soft/70',
        variant === 'grid' ? 'aspect-square w-full' : 'h-20 w-20',
      ].join(' ')}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          srcSet={imageSrcSet}
          sizes={imageSizes}
          alt={product.nama}
          width={variant === 'grid' ? 360 : 80}
          height={variant === 'grid' ? 360 : 80}
          loading={eager ? 'eager' : 'lazy'}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="grid h-full w-full place-items-center text-brand/45">
          <Package className="h-7 w-7" strokeWidth={1.6} aria-hidden="true" />
        </div>
      )}
    </div>
  );

  const titleEl = to ? (
    <h3 className="line-clamp-2 text-[14px] font-bold leading-5 text-ink">
      <Link
        to={to}
        className="hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {product.nama}
      </Link>
    </h3>
  ) : (
    <h3 className="line-clamp-2 text-[14px] font-bold leading-5 text-ink">
      {product.nama}
    </h3>
  );

  const unitPills = product.satuan.length > 1 && (
    <div className="flex min-w-0 flex-wrap gap-2">
      {visibleUnits.map((unit) => (
        <UnitPill
          key={unit.id}
          label={unit.label}
          selected={unit.id === activeUnit?.id}
          outOfStock={unit.stok <= 0}
          compact
          onClick={() => handleSelectUnit(unit.id)}
        />
      ))}
      {hiddenCount > 0 && (
        <Link
          to={detailPath}
          aria-label={`Lihat ${hiddenCount} satuan lainnya`}
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-[10px] border border-line bg-ground px-2.5 text-[12px] font-bold whitespace-nowrap text-brand transition-colors hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:px-3"
        >
          +{hiddenCount} lagi
        </Link>
      )}
    </div>
  );

  const actionEl = isOutOfStock ? (
    <Button size="sm" variant="secondary" disabled>
      Stok Habis
    </Button>
  ) : currentQuantity > 0 ? (
    <QuantityStepper
      value={currentQuantity}
      max={currentStock}
      mode="card"
      itemName={product.nama}
      onChange={handleQtyChange}
    />
  ) : (
    <Button size="sm" onClick={() => handleQtyChange(1)}>
      + Keranjang
    </Button>
  );

  const priceEl = activeUnit && (
    <PriceText
      amount={activeUnit.harga}
      unitSuffix={product.satuan.length === 1 ? activeUnit.label : undefined}
      size={variant === 'row' ? 'sm' : 'md'}
    />
  );

  if (variant === 'row') {
    return (
      <article className="flex gap-3 rounded-[12px] border border-line bg-white p-3">
        {imageBox}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            {titleEl}
            {stockBadge}
          </div>
          {unitPills}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="space-y-0.5">
              {priceEl}
              {stockLineEl}
            </div>
            {actionEl}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="flex flex-col gap-2.5 rounded-[12px] border border-line bg-white p-3">
      {imageBox}
      {stockBadge && <div>{stockBadge}</div>}
      {titleEl}
      {unitPills}
      <div className="mt-auto flex flex-col gap-2 pt-1">
        <div className="space-y-0.5">
          {priceEl}
          {stockLineEl}
        </div>
        {actionEl}
      </div>
    </article>
  );
}
