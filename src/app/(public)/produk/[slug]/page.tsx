'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Product } from '@/types/database';
import BookingModal from '@/components/public/BookingModal';
import { ArrowLeft, CalendarCheck, Clock, Loader2, Package, ShieldCheck } from 'lucide-react';

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const supabase = createClient();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const fetchProduct = async () => {
      const { data } = await supabase
        .from('products')
        .select('*')
        .eq('slug', slug)
        .single();

      if (data) setProduct(data as Product);
      setLoading(false);
    };

    if (slug) fetchProduct();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-slate-900">Produk tidak ditemukan</h2>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-orange-600">
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-orange-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-2">
        {/* Foto Produk */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full max-h-[420px] w-full object-cover"
            />
          ) : (
            <div className="flex h-80 items-center justify-center text-slate-400">
              <Package className="h-16 w-16" />
            </div>
          )}
        </div>

        {/* Info & Tombol Booking */}
        <div className="flex flex-col justify-between">
          <div>
            <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-600">
              Divisi {product.division}
            </span>

            <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-orange-600">
                Rp {Number(product.price).toLocaleString('id-ID')}
              </span>
              {product.duration_info && (
                <span className="inline-flex items-center gap-1 text-sm font-medium text-slate-500">
                  <Clock className="h-4 w-4" />
                  {product.duration_info}
                </span>
              )}
            </div>

            <div className="mt-6 border-t border-slate-100 pt-6">
              <h3 className="text-sm font-bold text-slate-900">Deskripsi &amp; Spesifikasi</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {product.description || 'Tidak ada deskripsi tambahan.'}
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-4 border-t border-slate-100 pt-6">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Dikerjakan langsung oleh tim teknisi siswa terlatih &amp; guru pembimbing TAV.</span>
            </div>

            <button
              onClick={() => setIsModalOpen(true)}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-4 text-base font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-700"
            >
              <CalendarCheck className="h-5 w-5" />
              Pesan Sekarang
            </button>
          </div>
        </div>
      </div>

      <BookingModal
        product={product}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
}