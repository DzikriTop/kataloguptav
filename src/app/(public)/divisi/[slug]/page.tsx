import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProductCard from '@/components/public/ProductCard';
import { DivisionType, Product } from '@/types/database';
import { ArrowLeft } from 'lucide-react';

const SLUG_TO_DIVISION: Record<string, DivisionType> = {
  dokumentasi: 'Dokumentasi',
  'sound-system': 'Sound System',
  produk: 'Produk',
  'ac-cctv': 'AC & CCTV',
};

export default async function DivisionCatalogPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const divisionName = SLUG_TO_DIVISION[slug];

  if (!divisionName) return notFound();

  const supabase = await createClient();
  const { data: products } = await supabase
    .from('products')
    .select('*')
    .eq('division', divisionName)
    .eq('is_available', true)
    .order('created_at', { ascending: false });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <Link
        href="/#divisi"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-orange-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Semua Divisi
      </Link>

      <div className="mt-4 border-b border-slate-100 pb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-orange-600">
          Katalog Layanan
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          Divisi {divisionName}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Pilih paket layanan atau produk di bawah ini untuk melihat detail spesifikasi dan melakukan pemesanan jadwal.
        </p>
      </div>

      {!products || products.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-200 py-16 text-center">
          <p className="text-sm font-medium text-slate-500">
            Belum ada produk atau layanan yang tersedia pada divisi ini.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {(products as Product[]).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}