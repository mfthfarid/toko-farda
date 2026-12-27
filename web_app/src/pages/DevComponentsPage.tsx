import { ShoppingBag, ShoppingCart, Truck } from 'lucide-react';
import { useState } from 'react';
import { Banner } from '../components/Banner';
import { OrderSummary } from '../components/OrderSummary';
import { PriceText } from '../components/PriceText';
import { ProductCard } from '../components/ProductCard';
import { QuantityStepper } from '../components/QuantityStepper';
import { StepIndicator } from '../components/StepIndicator';
import { UnitPill } from '../components/UnitPill';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Chip } from '../components/ui/Chip';
import { EmptyState } from '../components/ui/EmptyState';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Skeleton } from '../components/ui/Skeleton';
import { Textarea } from '../components/ui/Textarea';
import type { Product } from '../types/api';

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'dev-normal',
    nama: 'Beras Setra Ramos Super',
    kategoriId: 'sembako',
    kategoriNama: 'Sembako',
    satuan: [
      { id: 'u1', label: '5 kg', harga: 68500, stok: 15, menipis: false, isBaseUnit: true },
      { id: 'u2', label: '10 kg', harga: 135000, stok: 8, menipis: false, isBaseUnit: false },
    ],
  },
  {
    id: 'dev-menipis',
    nama: 'Minyak Goreng Pouch 2 Liter',
    kategoriId: 'minyak',
    kategoriNama: 'Minyak',
    satuan: [{ id: 'u3', label: 'pouch', harga: 34000, stok: 3, menipis: true, isBaseUnit: true }],
  },
  {
    id: 'dev-habis',
    nama: 'Gula Pasir Kristal 1 kg',
    kategoriId: 'sembako',
    kategoriNama: 'Sembako',
    satuan: [{ id: 'u4', label: 'bks', harga: 17500, stok: 0, menipis: false, isBaseUnit: true }],
  },
  {
    id: 'dev-varian-habis',
    nama: 'Tepung Terigu Serbaguna',
    kategoriId: 'sembako',
    kategoriNama: 'Sembako',
    satuan: [
      { id: 'u5', label: '1 kg', harga: 12500, stok: 12, menipis: false, isBaseUnit: true },
      { id: 'u6', label: '500 gr', harga: 6500, stok: 0, menipis: false, isBaseUnit: false },
    ],
  },
];

function SectionBlock({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-[12px] border border-line bg-white p-4 sm:p-6">
      <h2 className="border-b border-line pb-2 text-[17px] font-extrabold text-ink">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function DevComponentsPage() {
  const [activeChip, setActiveChip] = useState('semua');
  const [selectedUnit, setSelectedUnit] = useState('5kg');
  const [stepperCard, setStepperCard] = useState(1);
  const [stepperCart, setStepperCart] = useState(2);
  const [cardQtys, setCardQtys] = useState<Record<string, number>>({
    'dev-menipis': 1,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[22px] font-extrabold text-ink">
            Galeri Komponen Dasar
          </h1>
          <p className="text-[13px] text-mute">
            Halaman pengembangan (`/ _komponen`) untuk memeriksa seluruh komponen bagian 5 beserta keadaannya.
          </p>
        </div>
        <Badge variant="amber" dot>
          Data Contoh (Dev)
        </Badge>
      </div>

      <SectionBlock title="1. Button">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button size="sm">Ukuran sm (40px)</Button>
          <Button disabled>Nonaktif</Button>
          <Button loading>Memuat...</Button>
        </div>
      </SectionBlock>

      <SectionBlock title="2. Input, Textarea, Select">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Nomor WhatsApp atau Email"
            placeholder="Contoh: 08123456789"
            hint="Gunakan nomor WhatsApp aktif."
          />
          <Input
            label="Input dengan Galat"
            defaultValue="abc"
            error="Format nomor WhatsApp belum valid."
          />
          <Input
            label="Input Nonaktif"
            defaultValue="Budi Santoso"
            disabled
          />
          <Select
            label="Kecamatan / Kota"
            defaultValue=""
            placeholder="Pilih kecamatan tujuan"
            options={[
              { value: 'sukmajaya', label: 'Kec. Sukmajaya, Kota Depok' },
              { value: 'beji', label: 'Kec. Beji, Kota Depok' },
            ]}
          />
          <Textarea
            label="Alamat Lengkap & Patokan"
            placeholder="Nama jalan, nomor rumah, RT/RW..."
          />
          <Textarea
            label="Catatan (Galat)"
            defaultValue=""
            error="Alamat wajib diisi untuk pengantaran."
          />
        </div>
      </SectionBlock>

      <SectionBlock title="3. Chip & UnitPill">
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Chip active={activeChip === 'semua'} onClick={() => setActiveChip('semua')}>
              Semua
            </Chip>
            <Chip active={activeChip === 'sembako'} onClick={() => setActiveChip('sembako')}>
              Sembako &amp; Beras
            </Chip>
            <Chip disabled>Kategori Nonaktif</Chip>
          </div>
          <div className="flex flex-wrap gap-2">
            <UnitPill
              label="5 kg"
              selected={selectedUnit === '5kg'}
              onClick={() => setSelectedUnit('5kg')}
            />
            <UnitPill
              label="10 kg"
              selected={selectedUnit === '10kg'}
              onClick={() => setSelectedUnit('10kg')}
            />
            <UnitPill label="25 kg" outOfStock />
          </div>
        </div>
      </SectionBlock>

      <SectionBlock title="4. Badge & PriceText">
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="info" dot>
            Info / Diproses
          </Badge>
          <Badge variant="amber" dot>
            Stok Menipis
          </Badge>
          <Badge variant="muted">Stok Habis</Badge>
        </div>
        <div className="flex flex-wrap items-baseline gap-6 pt-2">
          <PriceText amount={17500} unitSuffix="bks" size="sm" />
          <PriceText amount={28000} unitSuffix="1 kg" size="md" />
          <PriceText amount={168000} size="lg" />
        </div>
      </SectionBlock>

      <SectionBlock title="5. QuantityStepper">
        <div className="flex flex-wrap items-center gap-6">
          <div className="space-y-1">
            <p className="text-[12px] font-bold text-mute">Mode Kartu (maks 5)</p>
            <QuantityStepper
              value={stepperCard}
              max={5}
              mode="card"
              onChange={(v) => setStepperCard(Math.max(1, v))}
            />
          </div>
          <div className="space-y-1">
            <p className="text-[12px] font-bold text-mute">Mode Keranjang (1 = minus nonaktif)</p>
            <QuantityStepper
              value={stepperCart}
              max={2}
              mode="cart"
              onChange={setStepperCart}
            />
          </div>
          <div className="space-y-1">
            <p className="text-[12px] font-bold text-mute">Nonaktif</p>
            <QuantityStepper value={1} max={5} disabled onChange={() => {}} />
          </div>
        </div>
      </SectionBlock>

      <SectionBlock title="6. ProductCard (Varian Grid & Row)">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {SAMPLE_PRODUCTS.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              variant="grid"
              quantity={cardQtys[p.id] ?? 0}
              onQuantityChange={(_unitId, nextQty) =>
                setCardQtys((prev) => ({ ...prev, [p.id]: nextQty }))
              }
            />
          ))}
        </div>
        <div className="space-y-3 pt-2">
          <p className="text-[13px] font-bold text-ink">Varian Row (Mobile Belanja Cepat)</p>
          <div className="grid gap-3 lg:grid-cols-2">
            {SAMPLE_PRODUCTS.slice(0, 2).map((p) => (
              <ProductCard
                key={`row-${p.id}`}
                product={p}
                variant="row"
                quantity={cardQtys[p.id] ?? 0}
                onQuantityChange={(_unitId, nextQty) =>
                  setCardQtys((prev) => ({ ...prev, [p.id]: nextQty }))
                }
              />
            ))}
          </div>
        </div>
      </SectionBlock>

      <SectionBlock title="7. Banner, OrderSummary, StepIndicator">
        <Banner
          title="Sembako Lengkap, Diantar Cepat ke Rumah"
          subtitle="Pilih kebutuhan harian dan cek perkiraan ongkir sebelum masuk."
          icon={<Truck className="h-5 w-5" strokeWidth={2} aria-hidden="true" />}
          action={<Button>Mulai Belanja</Button>}
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <OrderSummary
            itemCount={4}
            subtotal={168000}
            shippingFee={8000}
            shippingLabel="Estimasi Ongkir (Antar ke Rumah)"
            total={176000}
          />
          <OrderSummary
            itemCount={2}
            subtotal={96500}
            shippingFee={0}
            shippingLabel="Ambil di Toko"
            total={96500}
          />
        </div>

        <div className="space-y-4 rounded-[12px] border border-line bg-ground p-4">
          <StepIndicator currentStep={1} />
          <StepIndicator currentStep={2} />
        </div>
      </SectionBlock>

      <SectionBlock title="8. EmptyState & Skeleton">
        <div className="grid gap-4 lg:grid-cols-2">
          <EmptyState
            icon={<ShoppingCart className="h-6 w-6" strokeWidth={1.9} aria-hidden="true" />}
            title="Keranjang Masih Kosong"
            description="Tambahkan sembako atau kebutuhan harian dari katalog untuk mulai berbelanja."
            action={
              <Button>
                <ShoppingBag className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                Mulai Belanja
              </Button>
            }
          />
          <div className="space-y-3 rounded-[12px] border border-line bg-white p-4">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </SectionBlock>
    </div>
  );
}
