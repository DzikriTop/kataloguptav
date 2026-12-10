'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Booking } from '@/types/database';
import { CheckCircle2, Loader2, QrCode, MessageCircle, Copy } from 'lucide-react';

export default function PaymentPage() {
  const { bookingCode } = useParams<{ bookingCode: string }>();
  const supabase = createClient();

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);

  const qrisImage = process.env.NEXT_PUBLIC_QRIS_IMAGE_PATH || '/images/qris-up-tav.png';
  const adminWa = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '6281234567890';

  useEffect(() => {
    const fetchBooking = async () => {
      const { data } = await supabase
        .from('bookings')
        .select('*, products(name, division, duration_info)')
        .eq('booking_code', bookingCode)
        .single();

      if (data) setBooking(data as unknown as Booking);
      setLoading(false);
    };

    if (bookingCode) fetchBooking();
  }, [bookingCode]);

  const handleConfirmPayment = async () => {
    if (!booking) return;
    setConfirming(true);

    const { error } = await supabase
      .from('bookings')
      .update({ status: 'paid', updated_at: new Date().toISOString() })
      .eq('id', booking.id);

    if (!error) {
      setBooking({ ...booking, status: 'paid' });
    }
    setConfirming(false);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h2 className="text-xl font-bold">Kode Booking Tidak Ditemukan</h2>
      </div>
    );
  }

  const waMessage = encodeURIComponent(
    `Halo Admin Unit Produksi TAV, saya ingin mengonfirmasi pembayaran booking:\n` +
    `• Kode: ${booking.booking_code}\n` +
    `• Nama: ${booking.customer_name}\n` +
    `• Layanan: ${booking.products?.name}\n` +
    `• Jadwal: ${booking.booking_date} (${booking.time_slot})\n` +
    `• Total: Rp ${Number(booking.total_price).toLocaleString('id-ID')}`
  );

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-600">
            <QrCode className="h-3.5 w-3.5" />
            Pembayaran QRIS
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
            Selesaikan Pembayaran Anda
          </h1>
          <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-sm font-bold text-slate-800">
            {booking.booking_code}
            <button
              onClick={() => navigator.clipboard.writeText(booking.booking_code)}
              title="Salin Kode"
              className="text-slate-500 hover:text-orange-600"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Ringkasan Pesanan */}
        <div className="mt-6 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Pemesan</span>
            <span className="font-semibold text-slate-900">{booking.customer_name}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Layanan</span>
            <span className="font-semibold text-slate-900">{booking.products?.name}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Jadwal</span>
            <span className="font-semibold text-slate-900">
              {booking.booking_date} • {booking.time_slot}
            </span>
          </div>
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold">
            <span>Total Tagihan</span>
            <span className="text-orange-600">
              Rp {Number(booking.total_price).toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {/* QRIS Box */}
        <div className="mt-6 flex flex-col items-center rounded-xl border border-slate-200 p-6 text-center">
          <img
            src={qrisImage}
            alt="QRIS Unit Produksi TAV"
            className="h-60 w-60 rounded-lg border border-slate-100 object-contain"
          />
          <p className="mt-3 text-xs text-slate-500">
            Scan kode QRIS di atas menggunakan aplikasi M-Banking atau E-Wallet (GoPay, OVO, DANA, ShopeePay).
          </p>
        </div>

        {/* Status & Tombol Konfirmasi */}
        <div className="mt-6 space-y-3">
          {booking.status === 'pending' ? (
            <button
              onClick={handleConfirmPayment}
              disabled={confirming}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-700"
            >
              {confirming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Saya Sudah Transfer / Bayar QRIS
            </button>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center text-sm font-semibold text-emerald-800">
              Status Pembayaran: <span className="uppercase">{booking.status}</span> — Terima kasih!
            </div>
          )}

          <a
            href={`https://wa.me/${adminWa}?text=${waMessage}`}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-600 bg-white py-3 text-sm font-bold text-emerald-700 transition hover:bg-emerald-50"
          >
            <MessageCircle className="h-4 w-4" />
            Kirim Bukti Pembayaran via WhatsApp Admin
          </a>

          <div className="pt-2 text-center">
            <Link href="/" className="text-xs font-medium text-slate-500 hover:text-orange-600">
              Kembali ke Halaman Utama
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}