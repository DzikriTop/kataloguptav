'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  CheckCircle2,
  Clock,
  Upload,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
  ArrowRight,
} from 'lucide-react';

interface BookingDetail {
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

interface QrisPaymentPageProps {
  params?: Promise<{ bookingCode: string }>;
}

export default function QrisUploadPaymentPage(_props: QrisPaymentPageProps) {
  const router = useRouter();
  const params = useParams<{ bookingCode: string }>();
  const searchParams = useSearchParams();
  const bookingCode = params?.bookingCode || '';
  const methodParam = (searchParams?.get('method') || 'qris').toLowerCase();
  const schemeParam = (searchParams?.get('scheme') || 'full').toLowerCase();

  const [supabase] = useState(() => createClient());
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [cashConfirmed, setCashConfirmed] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const qrisImagePath =
    process.env.NEXT_PUBLIC_QRIS_IMAGE_PATH || '/images/qris-up-tav.png';

  const fetchBookingDetail = useCallback(async () => {
    if (!bookingCode) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg(null);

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
        .eq('booking_code', bookingCode)
        .single();

      if (error) {
        setErrorMsg('Data pesanan tidak ditemukan: ' + error.message);
      } else {
        setBooking(data as unknown as BookingDetail);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memuat detail pesanan.'
      );
    } finally {
      setLoading(false);
    }
  }, [bookingCode, supabase]);

  useEffect(() => {
    fetchBookingDetail();
  }, [fetchBookingDetail]);

  const handleUploadProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !booking) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Bukti transfer harus berupa file gambar (JPG/PNG/WEBP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran file bukti transfer maksimal 5 MB.');
      return;
    }

    setUploading(true);
    setErrorMsg(null);

    try {
      const fileExt = file.name.split('.').pop() || 'png';
      const filePath = `${booking.booking_code}-${Date.now()}.${fileExt}`;
      const candidateBuckets = ['payment-proofs', 'product-images', 'images'];

      let uploadedUrl: string | null = null;
      let lastErr = 'Bucket penyimpanan bukti pembayaran belum tersedia.';

      for (const bucket of candidateBuckets) {
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(filePath, file, { upsert: true });

        if (!uploadError) {
          const { data: urlData } = supabase.storage
            .from(bucket)
            .getPublicUrl(filePath);
          uploadedUrl = urlData.publicUrl;
          break;
        }

        lastErr = uploadError.message;
        if (!uploadError.message.toLowerCase().includes('bucket not found')) {
          break;
        }
      }

      if (!uploadedUrl) {
        throw new Error(lastErr);
      }

      const { error: updateError } = await supabase
        .from('bookings')
        .update({
          payment_proof_url: uploadedUrl,
          status: booking.status === 'pending' ? 'paid' : booking.status,
          updated_at: new Date().toISOString(),
        })
        .eq('id', booking.id);

      if (updateError) {
        throw new Error(updateError.message);
      }

      setBooking((prev) =>
        prev
          ? {
              ...prev,
              payment_proof_url: uploadedUrl,
              status: prev.status === 'pending' ? 'paid' : prev.status,
            }
          : prev
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengunggah bukti transfer.'
      );
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4 py-12">
        <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-800">
            {errorMsg || 'Pesanan tidak ditemukan.'}
          </p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="mt-4 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  // Tombol Next hanya terbuka jika bukti bayar sudah diunggah, konfirmasi cash, atau status sudah verified
  const isCashPayment = methodParam === 'cash';
  const isDpScheme = schemeParam === 'dp';
  const payableAmount = isDpScheme
    ? Math.ceil(Number(booking.total_price) * 0.5)
    : Number(booking.total_price);

  const hasUploadedProof = Boolean(booking.payment_proof_url);
  const isVerifiedStatus =
    booking.status === 'paid' ||
    booking.status === 'confirmed' ||
    booking.status === 'completed';
  const canProceed = isCashPayment
    ? cashConfirmed || isVerifiedStatus
    : hasUploadedProof || isVerifiedStatus;

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {isCashPayment ? 'Konfirmasi Pembayaran Cash' : 'Pembayaran QRIS'}
            </h1>
            <p className="text-xs text-slate-500">Kode: {booking.booking_code}</p>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              canProceed
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700'
            }`}
          >
            {canProceed ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isCashPayment ? 'Siap Bayar Cash' : 'Bukti Terunggah'}
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5" />
                {isCashPayment ? 'Menunggu Konfirmasi' : 'Wajib Upload Bukti'}
              </>
            )}
          </span>
        </div>

        {/* Ringkasan Tagihan */}
        <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Layanan</span>
            <span className="font-semibold text-slate-900">{booking.products?.name}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Pemesan</span>
            <span className="font-medium text-slate-800">{booking.customer_name}</span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Skema Bayar</span>
            <span className="font-medium text-slate-800">
              {isDpScheme ? 'DP Booking (50%)' : 'Bayar Lunas (100%)'} • {methodParam.toUpperCase()}
            </span>
          </div>
          {isDpScheme && (
            <div className="flex justify-between py-1 text-xs text-slate-500">
              <span>Total Keseluruhan</span>
              <span>Rp {Number(booking.total_price).toLocaleString('id-ID')}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base">
            <span className="font-semibold text-slate-700">
              {isDpScheme ? 'Nominal DP Dibayar' : 'Total Bayar'}
            </span>
            <span className="font-extrabold text-orange-600">
              Rp {payableAmount.toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {isCashPayment ? (
          <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50/50 p-4 text-xs text-slate-700">
            <p className="font-bold text-slate-900">Instruksi Pembayaran Cash / Tunai:</p>
            <p className="mt-1 leading-relaxed">
              Silakan tunjukkan kode booking <strong>{booking.booking_code}</strong> dan lakukan
              pembayaran {isDpScheme ? 'DP 50%' : 'lunas'} sebesar{' '}
              <strong>Rp {payableAmount.toLocaleString('id-ID')}</strong> secara langsung kepada
              petugas Unit Produksi TAV di studio/ruang UP.
            </p>
            <label className="mt-3 flex cursor-pointer items-center gap-2 font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={cashConfirmed}
                onChange={(e) => setCashConfirmed(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
              Saya siap melakukan pembayaran cash sesuai nominal di atas
            </label>
          </div>
        ) : (
          <>
            {/* Gambar QRIS Statis */}
            <div className="mt-6 text-center">
              <p className="text-xs text-slate-600">
                Scan kode QRIS di bawah ini sesuai nominal{' '}
                <strong>Rp {payableAmount.toLocaleString('id-ID')}</strong>, lalu unggah screenshot
                bukti pembayaran untuk membuka tombol lanjut.
              </p>

              <div className="mx-auto mt-4 flex h-60 w-60 items-center justify-center rounded-xl border border-slate-200 bg-white p-3">
                <img
                  src={qrisImagePath}
                  alt="QRIS Unit Produksi TAV"
                  className="h-full w-full object-contain"
                />
              </div>
            </div>

            {/* Form Wajib Upload Bukti Transfer */}
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
              <label className="block text-xs font-bold text-slate-800">
                Unggah Bukti Transfer QRIS <span className="text-rose-600">*</span>
              </label>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Format JPG/PNG/WEBP (maks. 5 MB). Tombol Lanjut otomatis aktif setelah upload berhasil.
              </p>

              <div className="mt-3 flex flex-col gap-3">
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-xs font-semibold text-orange-700 shadow-sm transition hover:bg-orange-50">
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Mengunggah Bukti...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      {hasUploadedProof ? 'Ganti Foto Bukti Transfer' : 'Pilih Foto Bukti Transfer'}
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploading}
                    onChange={handleUploadProof}
                    className="hidden"
                  />
                </label>

                {booking.payment_proof_url && (
                  <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-800">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <ImageIcon className="h-4 w-4 text-emerald-600" />
                      Bukti transfer berhasil diterima
                    </span>
                    <a
                      href={booking.payment_proof_url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold underline hover:text-emerald-950"
                    >
                      Lihat Foto
                    </a>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Tombol Next Terkunci Sebelum Syarat Bayar Terpenuhi */}
        <div className="mt-6">
          <button
            type="button"
            disabled={!canProceed || uploading}
            onClick={() => router.push('/')}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {canProceed ? (
              <>
                Lanjut &amp; Selesaikan Pesanan
                <ArrowRight className="h-4 w-4" />
              </>
            ) : isCashPayment ? (
              'Centang Konfirmasi Pembayaran Cash'
            ) : (
              'Unggah Bukti Bayar Terlebih Dahulu'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}