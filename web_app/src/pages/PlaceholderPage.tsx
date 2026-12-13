export interface PlaceholderPageProps {
  title: string;
}

export default function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <section className="rounded-[12px] border border-line bg-white p-6">
      <h1 className="text-[20px] font-extrabold text-ink">{title}</h1>
      <p className="mt-2 text-[14px] text-mute">
        Kerangka rute siap. Konten halaman ini akan dibangun pada fase berikutnya.
      </p>
    </section>
  );
}
