'use client';

interface ProductImageBoxProps {
  src?: string | null;
  alt: string;
  variant?: 'card' | 'detail';
}

export default function ProductImageBox({
  src,
  alt,
  variant = 'detail',
}: ProductImageBoxProps) {
  if (!src) {
    return (
      <div
        className={`flex w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-400 ${
          variant === 'card' ? 'aspect-[4/5]' : 'min-h-[300px]'
        }`}
      >
        Belum ada foto layanan
      </div>
    );
  }

  return (
    <div
      className={`flex w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50/70 p-2 ${
        variant === 'card'
          ? 'aspect-[4/5]'
          : 'min-h-[320px] max-h-[540px]'
      }`}
    >
      {/* object-contain memastikan seluruh teks & tepi poster/flyer tampil utuh tanpa terpotong */}
      <img
        src={src}
        alt={alt}
        className="h-full w-full rounded-xl object-contain"
      />
    </div>
  );
}