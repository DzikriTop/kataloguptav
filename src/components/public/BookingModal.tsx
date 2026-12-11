'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Calendar, Clock, X, Loader2, Package, Wrench } from 'lucide-react';

interface ProductInfo {
  id: string;
  name: string;
  division: string; // 'Dokumentasi' | 'Sound System' | 'Produk' | 'AC & CCTV'
  pricing_unit?: 'paket' | 'strip' | 'unit' | 'pcs' | string | null;
  price?: number;
  duration_info?: string | null;
  price_internal?: number;
  price_public?: number;
  harga_internal?: number;
  harga_umum?: number;
}

interface BookingModalProps {
  product: ProductInfo;
  isOpen: boolean;
  onClose: () => void;
}

export default function BookingModal({ product, isOpen, onClose }: BookingModalProps) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  // Deteksi apakah divisi berupa barang/merch ('Produk') atau layanan/sewa jasa
  const unitFromDb = (product.pricing_unit || '').toLowerCase();
  const isMerchProduct =
    unitFromDb === 'pcs' || product.division.toLowerCase() === 'produk';
  const productNameLower = product.name.toLowerCase();

  // Deteksi layanan jasa yang dihitung per kuantitas (dari kolom pricing_unit atau nama produk)
  const isPhotoboothStrip =
    unitFromDb === 'strip' ||
    productNameLower.includes('photobooth') ||
    productNameLower.includes('strip');
  const isPerUnitService =
    !isMerchProduct &&
    (unitFromDb === 'unit' ||
      isPhotoboothStrip ||
      productNameLower.includes('cuci ac') ||
      productNameLower.includes('per unit'));

  const showQuantityInput = isMerchProduct || isPerUnitService;
  const quantityUnitLabel = isPhotoboothStrip
    ? 'strip'
    : isPerUnitService
      ? 'unit'
      : 'pcs';

  const [customerName, setCustomerName] = useState('');
  const [customerType, setCustomerType] = useState<'Internal Sekolah' | 'Umum'>('Internal Sekolah');
  const [customerPhone, setCustomerPhone] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(
    isMerchProduct ? 'Istirahat 1 (09.30 - 10.00)' : 'Pagi (08.00 - 12.00)'
  );
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const basePrice = Number(product.price ?? 0);
  const internalVal = Number(
    product.price_internal ?? product.harga_internal ?? basePrice
  );
  const publicVal = Number(
    product.price_public ?? product.harga_umum ?? internalVal
  );
  const unitPrice =
    customerType === 'Internal Sekolah' ? internalVal : publicVal;
  const totalPrice = showQuantityInput ? unitPrice * quantity : unitPrice;

  // Pilihan sesi waktu berbeda antara pengambilan produk vs jadwal jasa/sewa
  const timeOptions = isMerchProduct
    ? [
        'Istirahat 1 (09.30 - 10.00)',
        'Istirahat 2 (12.00 - 12.45)',
        'Pulang Sekolah (15.00 - 16.30)',
        'Jam Kerja Umum (08.00 - 15.00)',
      ]
    : [
        'Pagi (08.00 - 12.00)',
        'Siang (13.00 - 17.00)',
        'Full Day (08.00 - 17.00)',
        'Sesuai Kesepakatan Acara',
      ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const bookingCode = `TAV-${Date.now().toString().slice(-4)}${randomSuffix}`;

      // Gabungkan keterangan metode/jumlah ke dalam time_slot atau kolom notes
      const qtyText = showQuantityInput ? ` (${quantity} ${quantityUnitLabel})` : '';
      const formattedSlot = isMerchProduct
        ? `Ambil: ${timeSlot}${qtyText}${notes ? ` - ${notes}` : ''}`
        : `Layanan: ${timeSlot}${qtyText}${notes ? ` - ${notes}` : ''}`;

      const { error } = await supabase.from('bookings').insert({
        booking_code: bookingCode,
        product_id: product.id,
        customer_name: customerName.trim(),
        customer_type: customerType,
        customer_phone: customerPhone.trim(),
        booking_date: bookingDate,
        time_slot: formattedSlot,
        total_price: totalPrice,
        status: 'pending',
      });

      if (error) {
        throw new Error(error.message);
      }

      onClose();
      router.push(`/pembayaran/${bookingCode}`);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat pesanan. Silakan coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        {/* Header Modal */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
              {isMerchProduct ? (
                <Package className="h-5 w-5" />
              ) : (
                <Wrench className="h-5 w-5" />
              )}
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
                {isMerchProduct ? 'Pemesanan Produk / Merch' : `Booking Jasa • ${product.division}`}
              </span>
              <h2 className="text-base font-bold text-slate-900">{product.name}</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-sm">
          {/* Kategori Pemesan */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Kategori Pemesan
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['Internal Sekolah', 'Umum'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setCustomerType(type)}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    customerType === type
                      ? 'border-orange-600 bg-orange-50 text-orange-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Nama & WhatsApp */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Lengkap / Kelas
              </label>
              <input
                type="text"
                required
                placeholder={isMerchProduct ? 'Misal: Budi (XI TAV 1)' : 'Nama Pemesan / Instansi'}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nomor WhatsApp
              </label>
              <input
                type="tel"
                required
                placeholder="08xxxxxxxxxx"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Jumlah (untuk Produk/Merch maupun Jasa Per Strip / Per Unit) */}
          {showQuantityInput && (
            <div className="rounded-xl border border-orange-100 bg-orange-50/40 p-3">
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-800">
                  Jumlah Pesanan ({quantityUnitLabel})
                </label>
                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-orange-700 shadow-2xs">
                  @ Rp {Number(unitPrice).toLocaleString('id-ID')} / {quantityUnitLabel}
                </span>
              </div>
              <input
                type="number"
                min={1}
                max={500}
                required
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
              />
            </div>
          )}

          {/* Tanggal & Sesi Waktu (Dinamis sesuai Produk vs Jasa) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-orange-600" />
                {isMerchProduct ? 'Tanggal Pengambilan' : 'Tanggal Acara / Pengerjaan'}
              </label>
              <input
                type="date"
                required
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Clock className="h-3.5 w-3.5 text-orange-600" />
                {isMerchProduct ? 'Waktu Pengambilan' : 'Sesi Waktu Layanan'}
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
              >
                {timeOptions.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Catatan Tambahan */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              {isMerchProduct
                ? 'Catatan Varian / Desain / Lokasi Antar (Opsional)'
                : 'Lokasi Acara / Keluhan Service (Opsional)'}
            </label>
            <input
              type="text"
              placeholder={
                isMerchProduct
                  ? 'Misal: Ganci varian A 2pcs, ambil di ruang UP'
                  : 'Misal: Ruang Lab TAV / Aula Sekolah'
              }
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{errorMsg}</p>
          )}

          {/* Ringkasan Harga & Submit */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <div>
              <span className="block text-[11px] text-slate-500">Total Biaya</span>
              <span className="text-base font-extrabold text-orange-600">
                Rp {Number(totalPrice).toLocaleString('id-ID')}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-700 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memproses...
                </>
              ) : (
                'Lanjut Pembayaran'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}