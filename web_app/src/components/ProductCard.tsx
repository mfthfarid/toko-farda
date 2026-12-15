import { Package } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../types/api';
import { cldUrl } from '../utils/cloudinary';
import { PriceText } from './PriceText';
import { QuantityStepper } from './QuantityStepper';
import { UnitPill } from './UnitPill';
import { Badge } from './ui/Badge';
import { Button } from './ui/Button';

export const LOW_STOCK_THRESHOLD = 5;

export interface ProductCardProps {
  product: Product;
  variant?: 'grid' | 'row';
  quantity?: number;
  selectedUnitId?: string;
  onSelectUnit?: (unitId: string) => void;
  onQuantityChange?: (unitId: string, nextQty: number) => void;
  to?: string;
}

export function ProductCard({
  product,
  variant = 'grid',
  quantity = 0,
  selectedUnitId,
  onSelectUnit,
  onQuantityChange,
  to,
}: ProductCardProps) {
  const firstAvailable =
    product.satuan.find((u) => u.stok > 0) ?? product.satuan[0];
  const [internalUnitId, setInternalUnitId] = useState<string>(
    firstAvailable?.id ?? '',
  );

  const activeUnitId = selectedUnitId ?? internalUnitId;
  const activeUnit =
    product.satuan.find((u) => u.id === activeUnitId) ?? firstAvailable;

  const allOutOfStock = product.satuan.every((u) => u.stok <= 0);
  const currentStock = activeUnit?.stok ?? 0;
  const isOutOfStock = allOutOfStock || currentStock <= 0;
  const isLowStock = !isOutOfStock && currentStock <= LOW_STOCK_THRESHOLD;

  const handleSelectUnit = (unitId: string) => {
    setInternalUnitId(unitId);
    onSelectUnit?.(unitId);
  };

  const handleQtyChange = (nextQty: number) => {
    if (!activeUnit) return;
    onQuantityChange?.(activeUnit.id, nextQty);
  };

  const imageUrl = cldUrl(product.fotoThumbnailUrl ?? product.fotoUrl, {
    w: variant === 'grid' ? 360 : 160,
  });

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
          alt={product.nama}
          width={variant === 'grid' ? 360 : 80}
          height={variant === 'grid' ? 360 : 80}
          loading="lazy"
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
    <Link
      to={to}
      className="line-clamp-2 text-[14px] font-bold leading-5 text-ink hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {product.nama}
    </Link>
  ) : (
    <h3 className="line-clamp-2 text-[14px] font-bold leading-5 text-ink">
      {product.nama}
    </h3>
  );

  const unitPills = product.satuan.length > 1 && (
    <div className="flex flex-wrap gap-1.5">
      {product.satuan.map((unit) => (
        <UnitPill
          key={unit.id}
          label={unit.label}
          selected={unit.id === activeUnit?.id}
          outOfStock={unit.stok <= 0}
          onClick={() => handleSelectUnit(unit.id)}
        />
      ))}
    </div>
  );

  const actionEl = isOutOfStock ? (
    <Button size="sm" variant="secondary" disabled>
      Stok Habis
    </Button>
  ) : quantity > 0 ? (
    <QuantityStepper
      value={quantity}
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
            {priceEl}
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
      <div className="mt-auto flex flex-col gap-2.5 pt-1">
        {priceEl}
        {actionEl}
      </div>
    </article>
  );
}
