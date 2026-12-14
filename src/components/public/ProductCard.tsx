import Link from 'next/link';
import { Clock, ArrowRight, Package } from 'lucide-react';
import { Product } from '@/types/database';
import ProductImageBox from '@/components/public/ProductImageBox';

export default function ProductCard({ product }: { product: Product }) {
  return (
    <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:-translate-y-1 hover:border-orange-500 hover:shadow-lg">
      <div>
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400">
              <Package className="h-10 w-10" />
            </div>
          )}
          <span className="absolute left-3 top-3 rounded-md bg-white/95 px-2.5 py-1 text-[11px] font-bold text-orange-600 shadow-sm">
            {product.division}
          </span>
        </div>

        <div className="p-5">
          <h3 className="line-clamp-1 text-lg font-bold text-slate-900 group-hover:text-orange-600">
            {product.name}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
            {product.description || 'Layanan profesional dari Unit Produksi TAV.'}
          </p>
        </div>
      </div>

      <div className="border-t border-slate-100 px-5 py-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="block text-xs text-slate-500">Mulai dari</span>
            <span className="text-base font-extrabold text-slate-900">
              Rp {Number(product.price).toLocaleString('id-ID')}
            </span>
          </div>
          {product.duration_info && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
              <Clock className="h-3 w-3 text-orange-600" />
              {product.duration_info}
            </span>
          )}
        </div>

        <Link
          href={`/produk/${product.slug}`}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700"
        >
          Detail &amp; Pesan
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}