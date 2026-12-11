'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  Loader2,
  ArrowRight,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';

interface BookingDetail {
  id: string;
  booking_code: string;
  customer_name: string;
  booking_date: string;
  time_slot: string;
  total_price: number;
  status: 'pending' | 'paid' | 'confirmed' | 'completed' | 'cancelled';
  payment_proof_url?: string | null;
  products: {
    name: string;
    division: string;
  } | null;
}

export default function QrisUploadPaymentPage() {
  const params = useParams();
  const router = useRouter();
  const bookingCode = String(params?.bookingCode || '');

  const [supabase] = useState(() => createClient());
  const [booking, setBooking] = useState<BookingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const qrisImagePath =
    process.env.NEXT_PUBLIC_QRIS_IMAGE_PATH || '/images/qris-up-tav.png';

  // Ambil detail pesanan dari Supabase
  const fetchBooking = useCallback(async () => {
    if (!bookingCode) return;
    setLoading(true);
    setErrorMsg(null);

    const { data, error } = await supabase
      .from('bookings')
      .select(
        `
        id,
        booking_code,
        customer_name,
        booking_date,
        time_slot,
        total_price,
        status,
        payment_proof_url,
        products ( name, division )
      `
      )
      .eq('booking_code', bookingCode)
      .single();

    if (error || !data) {
      setErrorMsg('Data pesanan tidak ditemukan.');
    } else {
      setBooking(data as unknown as BookingDetail);
    }
    setLoading(false);
  }, [bookingCode, supabase]);

  useEffect(() => {
    fetchBooking();
  }, [fetchBooking]);

  // Upload bukti transfer QRIS ke Supabase Storage lalu simpan URL-nya ke tabel bookings
  const handleUploadProof = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !booking) return;

    // Validasi tipe dan ukuran file (maksimal 5 MB)
    if (!file.type.startsWith('image/')) {
      setErrorMsg('File harus berupa gambar (JPG, PNG, atau WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran gambar maksimal 5 MB.');
      return;
    }

    setUploading(true);
    setErrorMsg(null);

    try {
      const fileExt = file.name.split('.').pop() || 'png';
      const filePath = `${booking.booking_code}-${Date.now()}.${fileExt}`;

      // 1. Unggah gambar ke bucket 'payment-proofs'
      const { error: uploadError } = await supabase.storage
        .from('payment-proofs')
        .upload(filePath, file, { upsert: true });

      if (uploadError) {
        throw new Error('Gagal mengunggah bukti bayar: ' + uploadError.message);
      }

      // 2. Ambil public URL bukti transfer
      const { data: publicUrlData } = supabase.storage
        .from('payment-proofs')
        .getPublicUrl(filePath);

      const proofUrl = publicUrlData.publicUrl;

      // 3. Simpan URL bukti ke database (status tetap atau diperbarui tanpa perlu admin)
      const { error: updateError } = await supabase
        .from('bookings')
        .update({
          payment_proof_url: proofUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', booking.id);

      if (updateError) {
        throw new Error('Gagal menyimpan data bukti bayar: ' + updateError.message);
      }

      // 4. Update state lokal sehingga tombol Next langsung terbuka
      setBooking((prev) =>
        prev ? { ...prev, payment_proof_url: proofUrl } : prev
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah bukti.'
      );
    } finally {
      setUploading(false);
    }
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
      <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-rose-600">
        {errorMsg || 'Booking tidak ditemukan.'}
      </div>
    );
  }

  // Tombol Next hanya terbuka jika bukti bayar sudah diunggah atau status sudah paid/confirmed
  const hasUploadedProof = Boolean(booking.payment_proof_url);
  const isVerifiedStatus =
    booking.status === 'paid' ||
    booking.status === 'confirmed' ||
    booking.status === 'completed';
  const canProceed = hasUploadedProof || isVerifiedStatus;

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900">Pembayaran QRIS</h1>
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
                Bukti Terunggah
              </>
            ) : (
              <>
                <Clock className="h-3.5 w-3.5" />
                Wajib Upload Bukti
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
          <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-base">
            <span className="font-semibold text-slate-700">Total Transfer</span>
            <span className="font-extrabold text-orange-600">
              Rp {Number(booking.total_price).toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        {/* Gambar QRIS Statis */}
        <div className="mt-6 text-center">
          <p className="text-xs text-slate-600">
            Scan kode QRIS di bawah ini sesuai nominal tagihan, lalu unggah screenshot bukti
            pembayaran untuk membuka tombol lanjut.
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

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Tombol Next Terkunci Sebelum Bukti Diupload */}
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
            ) : (
              'Unggah Bukti Bayar Terlebih Dahulu'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}