'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Product } from '@/types/database';
import { X, Calendar, Clock, Loader2 } from 'lucide-react';

const TIME_SLOTS = [
  '07:30 - 11:30 (Sesi Pagi)',
  '12:30 - 16:30 (Sesi Siang)',
  '08:00 - 16:00 (Full Day)',
  'Fleksibel / Sesuai Kesepakatan',
];

export default function BookingModal({
  product,
  isOpen,
  onClose,
}: {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const supabase = createClient();

  const [loading, setLoading] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerType, setCustomerType] = useState<'Internal Sekolah' | 'Eksternal / Umum'>('Internal Sekolah');
  const [customerPhone, setCustomerPhone] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const generateBookingCode = () => {
    const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    const randomPart = Math.floor(100 + Math.random() * 900);
    return `TAV-${datePart}-${randomPart}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const bookingCode = generateBookingCode();

    const { error } = await supabase.from('bookings').insert({
      booking_code: bookingCode,
      product_id: product.id,
      customer_name: customerName,
      customer_type: customerType,
      customer_phone: customerPhone,
      booking_date: bookingDate,
      time_slot: timeSlot,
      notes,
      total_price: product.price,
      status: 'pending',
    });

    setLoading(false);

    if (error) {
      alert('Terjadi kesalahan saat membuat pesanan: ' + error.message);
      return;
    }

    router.push(`/pembayaran/${bookingCode}`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>

        <span className="inline-block rounded bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-600">
          Form Pemesanan
        </span>
        <h2 className="mt-2 text-xl font-bold text-slate-900">{product.name}</h2>
        <p className="text-sm font-semibold text-orange-600">
          Total: Rp {Number(product.price).toLocaleString('id-ID')}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nama Lengkap Pemesan / Instansi *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Contoh: Budi Santoso / OSIS SMA"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Kategori Pemesan *
              </label>
              <select
                value={customerType}
                onChange={(e) => setCustomerType(e.target.value as 'Internal Sekolah' | 'Eksternal / Umum')}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              >
                <option value="Internal Sekolah">Internal Sekolah (Siswa/Guru)</option>
                <option value="Eksternal / Umum">Eksternal / Umum</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nomor WhatsApp Aktif *
              </label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="081234567890"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-orange-600" />
                Tanggal Pelaksanaan *
              </label>
              <input
                type="date"
                required
                min={new Date().toISOString().split('T')[0]}
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Clock className="h-3.5 w-3.5 text-orange-600" />
                Slot Waktu *
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Catatan Tambahan / Lokasi Acara (Opsional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Misal: Aula Utama sekolah, butuh 2 mic wireless..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3 text-sm font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-700 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Memproses Pesanan...' : 'Lanjut ke Pembayaran QRIS'}
          </button>
        </form>
      </div>
    </div>
  );
}