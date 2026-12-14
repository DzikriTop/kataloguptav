'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  Search,
  Loader2,
  CheckCircle2,
  Clock,
  XCircle,
  PackageCheck,
  AlertCircle,
  ArrowRight,
  Calendar,
  Phone,
  User,
} from 'lucide-react';

interface CheckedBooking {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_type: string;
  customer_phone: string;
  booking_date: string;
  time_slot: string;
  total_price: number;
  status: string;
  payment_proof_url?: string | null;
  products?: {
    name?: string | null;
    division?: string | null;
  } | null;
}

export default function CekStatusPesananPage() {
  const [supabase] = useState(() => createClient());

  const [bookingCodeInput, setBookingCodeInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState<CheckedBooking | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sanitizeDigits = (val: string) => val.replace(/[^0-9]/g, '');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanCode = bookingCodeInput.trim().toUpperCase();
    const cleanPhone = sanitizeDigits(phoneInput).trim();

    if (!cleanCode) {
      setErrorMsg('Masukkan kode booking Anda (contoh: TAV-12345678).');
      return;
    }

    if (!cleanPhone) {
      setErrorMsg('Masukkan nomor WhatsApp yang digunakan saat memesan.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setBooking(null);

    try {
      const { data, error } = await supabase
        .from('bookings')
        .select(
          `
          id,
          booking_code,
          customer_name,
          customer_type,
          customer_phone,
          booking_date,
          time_slot,
          total_price,
          status,
          payment_proof_url,
          products (
            name,
            division
          )
        `
        )
        .eq('booking_code', cleanCode)
        .eq('customer_phone', cleanPhone)
        .maybeSingle();

      if (error) {
        throw new Error(error.message);
      }

      if (!data) {
        setErrorMsg(
          'Pesanan tidak ditemukan. Pastikan Kode Booking dan Nomor WhatsApp sesuai dengan data saat pemesanan.'
        );
      } else {
        setBooking(data as unknown as CheckedBooking);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memeriksa status pesanan.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getStatusDisplay = (status: string) => {
    switch (status.toLowerCase()) {
      case 'paid':
        return {
          label: 'Bukti Bayar Diterima • Menunggu Konfirmasi Jadwal',
          badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
          icon: <Clock className="h-4 w-4 text-sky-600" />,
          description:
            'Pembayaran atau bukti transfer Anda sudah tercatat. Tim Unit Produksi TAV akan segera memverifikasi pesanan Anda.',
        };
      case 'confirmed':
        return {
          label: 'Pesanan Dikonfirmasi & Dijadwalkan',
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
          description:
            'Pesanan Anda sudah dikonfirmasi oleh admin! Silakan datang/siapkan lokasi sesuai tanggal dan sesi waktu tertera.',
        };
      case 'completed':
        return {
          label: 'Selesai',
          badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
          icon: <PackageCheck className="h-4 w-4 text-teal-600" />,
          description:
            'Terima kasih telah menggunakan layanan Unit Produksi TAV.',
        };
      case 'cancelled':
        return {
          label: 'Dibatalkan',
          badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: <XCircle className="h-4 w-4 text-rose-600" />,
          description:
            'Pesanan ini telah dibatalkan. Silakan buat pesanan baru atau hubungi admin jika ada kekeliruan.',
        };
      default:
        return {
          label: 'Menunggu Pembayaran / Upload Bukti',
          badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: <Clock className="h-4 w-4 text-amber-600" />,
          description:
            'Pesanan belum lunas atau bukti pembayaran belum diunggah. Klik tombol lanjutkan pembayaran di bawah.',
        };
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      {/* Header Halaman */}
      <div className="text-center">
        <span className="inline-block rounded-full bg-orange-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-orange-600">
          Lacak Pesanan UP TAV
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Cek Status Pesanan
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-500 sm:text-sm">
          Masukkan <strong>Kode Booking</strong> dan <strong>Nomor WhatsApp</strong> yang Anda
          daftarkan untuk melihat perkembangan konfirmasi pesanan.
        </p>
      </div>

      {/* Form Pencarian */}
      <form
        onSubmit={handleSearch}
        className="mt-7 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
      >
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Kode Booking <span className="text-rose-600">*</span>
          </label>
          <input
            type="text"
            required
            placeholder="Contoh: TAV-48219012"
            value={bookingCodeInput}
            onChange={(e) => setBookingCodeInput(e.target.value.toUpperCase())}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold uppercase tracking-wide text-slate-900 focus:border-orange-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Nomor WhatsApp Pemesan <span className="text-rose-600">*</span>
          </label>
          <input
            type="tel"
            inputMode="numeric"
            required
            placeholder="Contoh: 081234567890"
            value={phoneInput}
            onChange={(e) => setPhoneInput(sanitizeDigits(e.target.value))}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none"
          />
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Mencari Pesanan...
            </>
          ) : (
            <>
              <Search className="h-4 w-4" />
              Periksa Status Sekarang
            </>
          )}
        </button>
      </form>

      {/* Hasil Pencarian Pesanan */}
      {booking && (() => {
        const statusInfo = getStatusDisplay(booking.status);
        return (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <span className="text-[11px] font-medium text-slate-400">Kode Booking</span>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {booking.booking_code}
                </h2>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${statusInfo.badgeClass}`}
              >
                {statusInfo.icon}
                {statusInfo.label}
              </span>
            </div>

            {/* Penjelasan Status */}
            <div className="mt-4 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
              {statusInfo.description}
            </div>

            {/* Rincian Pesanan */}
            <div className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between gap-4 py-1">
                <span className="text-slate-500">Produk / Layanan</span>
                <span className="text-right font-bold text-slate-900">
                  {booking.products?.name || 'Layanan UP TAV'}
                  {booking.products?.division ? ` (${booking.products.division})` : ''}
                </span>
              </div>

              <div className="flex justify-between gap-4 py-1">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <User className="h-3.5 w-3.5" /> Pemesan
                </span>
                <span className="font-medium text-slate-800">
                  {booking.customer_name} ({booking.customer_type})
                </span>
              </div>

              <div className="flex justify-between gap-4 py-1">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Phone className="h-3.5 w-3.5" /> WhatsApp
                </span>
                <span className="font-medium text-slate-800">{booking.customer_phone}</span>
              </div>

              <div className="flex justify-between gap-4 py-1">
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Tanggal
                </span>
                <span className="font-medium text-slate-800">{booking.booking_date}</span>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <span className="block text-[11px] font-semibold text-slate-500">
                  Detail Sesi &amp; Pilihan Paket:
                </span>
                <span className="mt-0.5 block font-medium text-slate-800">
                  {booking.time_slot}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                <span className="font-semibold text-slate-700">Total Tagihan</span>
                <span className="text-base font-extrabold text-orange-600">
                  Rp {Number(booking.total_price).toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Aksi Lanjutan jika masih pending */}
            {booking.status.toLowerCase() === 'pending' && (
              <div className="mt-5">
                <Link
                  href={`/pembayaran/${booking.booking_code}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-700"
                >
                  Lanjutkan Pembayaran / Upload Bukti
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}