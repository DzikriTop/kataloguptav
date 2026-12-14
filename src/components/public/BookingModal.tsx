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

  // Deteksi khusus layanan Photobooth (studio tetap di sekolah)
  const isPhotobooth = productNameLower.includes('photobooth');

  // Deteksi layanan jasa yang dihitung per kuantitas (dari kolom pricing_unit atau nama produk)
  const isPhotoboothStrip =
    unitFromDb === 'strip' ||
    isPhotobooth ||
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
  const [isHolidayDate, setIsHolidayDate] = useState(false);
  const [timeSlot, setTimeSlot] = useState(
    isPhotobooth
      ? 'Sesi Pagi (08.00 - 10.00)'
      : isMerchProduct
        ? 'Istirahat 1 (09.30 - 10.00)'
        : 'Pagi (08.00 - 12.00)'
  );
  const [quantity, setQuantity] = useState(1);
  const [extraStrips, setExtraStrips] = useState(0);
  const [extraPeople, setExtraPeople] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'cash'>('qris');
  const [paymentScheme, setPaymentScheme] = useState<'full' | 'dp'>('full');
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

  // Hitung paket bundling khusus Photobooth Strip: tiap kelipatan 3 strip hanya bayar 2 strip (misal 1 strip 10k -> 3 strip 20k)
  const bundleCount = isPhotoboothStrip ? Math.floor(quantity / 3) : 0;
  const remainderStrips = isPhotoboothStrip ? quantity % 3 : quantity;
  const normalSubtotal = showQuantityInput ? unitPrice * quantity : unitPrice;
  const baseCalculatedPrice = isPhotoboothStrip
    ? bundleCount * (unitPrice * 2) + remainderStrips * unitPrice
    : normalSubtotal;
  const extraStripCost = isPhotobooth ? extraStrips * 3000 : 0;
  const extraPeopleCost = isPhotobooth ? extraPeople * 2000 : 0;
  const totalPrice = baseCalculatedPrice + extraStripCost + extraPeopleCost;
  const bundleDiscount = Math.max(0, normalSubtotal - baseCalculatedPrice);
  const payableNow = paymentScheme === 'dp' ? Math.ceil(totalPrice * 0.5) : totalPrice;

  // Pilihan sesi waktu berbeda antara Photobooth (maks 15.00), produk, vs jadwal jasa umum
  const timeOptions = isPhotobooth
    ? [
        'Sesi Pagi (08.00 - 10.00)',
        'Istirahat 1 (09.30 - 10.00)',
        'Sesi Siang (10.00 - 12.00)',
        'Istirahat 2 (12.00 - 12.45)',
        'Sesi Sore (13.00 - 15.00)',
      ]
    : isMerchProduct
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

  // Validasi tanggal hari sekolah (Senin - Jumat) khusus untuk Photobooth
  const handleDateChange = (val: string) => {
    setBookingDate(val);
    if (!val || !isPhotobooth) {
      setIsHolidayDate(false);
      return;
    }

    const [year, month, day] = val.split('-').map(Number);
    const chosenDate = new Date(year, month - 1, day);
    const dayOfWeek = chosenDate.getDay(); // 0 = Minggu, 6 = Sabtu
    const weekend = dayOfWeek === 0 || dayOfWeek === 6;
    setIsHolidayDate(weekend);
  };

  // Batas minimal tanggal hari ini (YYYY-MM-DD)
  const todayStr = new Date().toISOString().split('T')[0];

  // Helper pembersih input agar Nama hanya huruf alfabet & spasi, dan No WA hanya angka 0-9
  const sanitizeAlphaOnly = (raw: string) =>
    raw.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ' -]/g, '');

  const sanitizeDigitsOnly = (raw: string) =>
    raw.replace(/[^0-9]/g, '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanName = sanitizeAlphaOnly(customerName).trim();
    const cleanPhone = sanitizeDigitsOnly(customerPhone).trim();

    if (!cleanName) {
      setErrorMsg('Nama hanya boleh berisi huruf alfabet.');
      return;
    }

    if (!cleanPhone) {
      setErrorMsg('Nomor WhatsApp hanya boleh berisi angka (0-9) tanpa simbol.');
      return;
    }

    if (isPhotobooth && isHolidayDate) {
      setErrorMsg('Hari Sabtu & Minggu adalah hari libur sekolah. Pilih hari Senin–Jumat.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const bookingCode = `TAV-${Date.now().toString().slice(-4)}${randomSuffix}`;

      const qtyText = showQuantityInput ? ` (${quantity} ${quantityUnitLabel})` : '';
      const bundleTag =
        isPhotoboothStrip && bundleCount > 0
          ? ` [Paket Bundling ${bundleCount}x3 strip - Hemat Rp ${bundleDiscount.toLocaleString('id-ID')}]`
          : '';
      const addOnParts: string[] = [];
      if (isPhotobooth && extraStrips > 0) {
        addOnParts.push(`+${extraStrips} strip cetak (@3rb)`);
      }
      if (isPhotobooth && extraPeople > 0) {
        addOnParts.push(`+${extraPeople} orang (@2rb)`);
      }
      const addOnTag = addOnParts.length > 0 ? ` | Add-on: ${addOnParts.join(', ')}` : '';
      const paymentTag = isPhotobooth
        ? ` | Bayar: ${paymentMethod.toUpperCase()} (${paymentScheme === 'dp' ? `DP 50% Rp ${payableNow.toLocaleString('id-ID')}` : 'Lunas'})`
        : '';

      const formattedSlot = isPhotobooth
        ? `Studio TAV: ${timeSlot}${qtyText}${bundleTag}${addOnTag}${paymentTag}`
        : isMerchProduct
          ? `Ambil: ${timeSlot}${qtyText}${notes ? ` - ${notes}` : ''}`
          : `Layanan: ${timeSlot}${qtyText}${notes ? ` - ${notes}` : ''}`;

      const { error } = await supabase.from('bookings').insert({
        booking_code: bookingCode,
        product_id: product.id,
        customer_name: cleanName,
        customer_type: customerType,
        customer_phone: cleanPhone,
        booking_date: bookingDate,
        time_slot: formattedSlot,
        total_price: totalPrice,
        status: 'pending',
      });

      if (error) {
        throw new Error(error.message);
      }

      onClose();
      if (isPhotobooth) {
        router.push(
          `/pembayaran/${bookingCode}?method=${paymentMethod}&scheme=${paymentScheme}`
        );
      } else {
        router.push(`/pembayaran/${bookingCode}`);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat pesanan. Silakan coba lagi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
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
                {isPhotobooth
                  ? 'Booking Studio Photobooth TAV'
                  : isMerchProduct
                    ? 'Pemesanan Produk / Merch'
                    : `Booking Jasa • ${product.division}`}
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
                pattern="[A-Za-zÀ-ÖØ-öø-ÿ' -]+"
                title="Nama hanya boleh berisi huruf alfabet"
                placeholder={isMerchProduct || isPhotobooth ? 'Misal: Budi Santoso' : 'Nama Pemesan / Instansi'}
                value={customerName}
                onBeforeInput={(e) => {
                  const nativeEvent = e.nativeEvent as InputEvent;
                  if (nativeEvent.data && /[^A-Za-zÀ-ÖØ-öø-ÿ' -]/.test(nativeEvent.data)) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  // Hanya izinkan huruf alfabet, spasi, apostrof, dan tanda hubung
                  setCustomerName(sanitizeAlphaOnly(e.target.value));
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nomor WhatsApp
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]+"
                title="Nomor telepon hanya boleh berisi angka (0-9)"
                required
                placeholder="081234567890"
                value={customerPhone}
                onBeforeInput={(e) => {
                  const nativeEvent = e.nativeEvent as InputEvent;
                  if (nativeEvent.data && /[^0-9]/.test(nativeEvent.data)) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  // Hanya izinkan angka 0-9 tanpa simbol, spasi, atau huruf
                  setCustomerPhone(sanitizeDigitsOnly(e.target.value));
                }}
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
              {isPhotoboothStrip && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-medium text-slate-600">
                    Promo Bundling: <strong>3 strip = Rp {(unitPrice * 2).toLocaleString('id-ID')}</strong>
                  </span>
                  {bundleDiscount > 0 ? (
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-bold text-emerald-700">
                      Hemat Rp {bundleDiscount.toLocaleString('id-ID')}!
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setQuantity(3)}
                      className="font-semibold text-orange-600 underline hover:text-orange-700"
                    >
                      Pilih 3 strip (Rp {(unitPrice * 2).toLocaleString('id-ID')})
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Add-on Khusus Photobooth: Tambah Strip (+3k) & Tambah Orang (+2k) */}
          {isPhotobooth && (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <span className="block text-xs font-bold text-slate-800">
                Tambahan (Add-on) Photobooth
              </span>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Tambah Strip
                    </label>
                    <span className="text-[11px] font-semibold text-orange-600">
                      +Rp 3.000 / strip
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={extraStrips}
                    onChange={(e) => setExtraStrips(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">
                      Tambah Orang
                    </label>
                    <span className="text-[11px] font-semibold text-orange-600">
                      +Rp 2.000 / orang
                    </span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={extraPeople}
                    onChange={(e) => setExtraPeople(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Tanggal & Sesi Waktu */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-orange-600" />
                {isPhotobooth
                  ? 'Tanggal Sesi (Hari Sekolah)'
                  : isMerchProduct
                    ? 'Tanggal Pengambilan'
                    : 'Tanggal Acara / Pengerjaan'}
              </label>
              <input
                type="date"
                required
                min={todayStr}
                value={bookingDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-xs focus:outline-none ${
                  isHolidayDate
                    ? 'border-rose-400 bg-rose-50 text-rose-700'
                    : 'border-slate-200 focus:border-orange-500'
                }`}
              />
              {isPhotobooth && (
                <p
                  className={`mt-1 text-[11px] font-medium ${
                    isHolidayDate ? 'text-rose-600' : 'text-slate-500'
                  }`}
                >
                  {isHolidayDate
                    ? 'Libur (Sabtu/Minggu tidak beroperasi)'
                    : 'Buka Senin – Jumat (Hari Sekolah)'}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Clock className="h-3.5 w-3.5 text-orange-600" />
                {isPhotobooth
                  ? 'Sesi Jam (Maks. 15.00)'
                  : isMerchProduct
                    ? 'Waktu Pengambilan'
                    : 'Sesi Waktu Layanan'}
              </label>
              <select
                value={timeSlot}
                disabled={isPhotobooth && isHolidayDate}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-orange-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              >
                {timeOptions.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Opsi Pembayaran Cash / QRIS & Skema DP khusus Photobooth */}
          {isPhotobooth && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-800">
                  Metode Pembayaran
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: 'qris', label: 'QRIS (Scan)' },
                      { value: 'cash', label: 'Cash / Tunai' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setPaymentMethod(m.value)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        paymentMethod === m.value
                          ? 'border-orange-600 bg-orange-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-800">
                  Skema Pembayaran Booking
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: 'full', label: 'Bayar Lunas (100%)' },
                      { value: 'dp', label: 'DP Booking (50%)' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => setPaymentScheme(s.value)}
                      className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                        paymentScheme === s.value
                          ? 'border-orange-600 bg-orange-50 text-orange-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Catatan Tambahan (Disembunyikan khusus untuk Photobooth) */}
          {!isPhotobooth && (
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
          )}

          {errorMsg && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{errorMsg}</p>
          )}

          {/* Ringkasan Harga & Submit */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <div>
              {bundleDiscount > 0 && (
                <span className="block text-[11px] font-medium text-slate-400 line-through">
                  Rp {Number(normalSubtotal).toLocaleString('id-ID')}
                </span>
              )}
              <span className="block text-[11px] text-slate-500">
                {isPhotobooth && paymentScheme === 'dp'
                  ? `DP 50% dari Rp ${Number(totalPrice).toLocaleString('id-ID')}`
                  : 'Total Biaya'}
              </span>
              <span className="text-base font-extrabold text-orange-600">
                Rp {Number(payableNow).toLocaleString('id-ID')}
              </span>
            </div>

            <button
              type="submit"
              disabled={submitting || (isPhotobooth && isHolidayDate)}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Memproses...
                </>
              ) : isPhotobooth && isHolidayDate ? (
                'Tanggal Libur'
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