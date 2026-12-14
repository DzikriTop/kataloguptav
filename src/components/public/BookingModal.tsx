'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Calendar, Clock, X, Loader2, Package, Wrench } from 'lucide-react';

interface ServiceVariantOption {
  label: string;
  price_internal: number;
  price_public: number;
}

interface BundleConfig {
  enabled: boolean;
  min_qty: number;
  bundle_price_internal: number;
  bundle_price_public: number;
  label?: string;
}

interface AddonConfigItem {
  label: string;
  price: number;
  unit: string;
}

interface ProductInfo {
  id: string;
  name: string;
  division: string;
  pricing_unit?: 'paket' | 'strip' | 'unit' | 'pcs' | string | null;
  price?: number;
  duration_info?: string | null;
  price_internal?: number;
  price_public?: number;
  harga_internal?: number;
  harga_umum?: number;
  service_variants?: ServiceVariantOption[] | null;
  bundle_config?: BundleConfig | null;
  addons_config?: AddonConfigItem[] | null;
}

interface BookingModalProps {
  product: ProductInfo;
  isOpen: boolean;
  onClose: () => void;
}

export default function BookingModal({ product, isOpen, onClose }: BookingModalProps) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const unitFromDb = (product.pricing_unit || '').toLowerCase();
  const isMerchProduct =
    unitFromDb === 'pcs' || product.division.toLowerCase() === 'produk';
  const productNameLower = product.name.toLowerCase();
  const isPhotobooth = productNameLower.includes('photobooth');

  // Ambil konfigurasi dinamis dari Admin (jika sudah diatur di web Admin)
  const dbVariants = Array.isArray(product.service_variants)
    ? product.service_variants.filter((v) => v?.label)
    : [];

  // Fallback otomatis untuk poster lama yang belum diisi manual di admin
  const fallbackVariants: ServiceVariantOption[] =
    dbVariants.length > 0
      ? dbVariants
      : productNameLower.includes('cuci ac')
        ? [
            { label: 'Cuci AC 1 PK', price_internal: 70000, price_public: 70000 },
            { label: 'Cuci AC 1/2 - 2 PK', price_internal: 80000, price_public: 80000 },
          ]
        : productNameLower.includes('instalasi ac') || productNameLower.includes('pasang ac')
          ? [
              { label: 'Instalasi Pertitik (1 fasa)', price_internal: 250000, price_public: 250000 },
              { label: 'Instalasi Pertitik (3 fasa)', price_internal: 550000, price_public: 550000 },
            ]
          : [];

  const activeVariants = fallbackVariants;
  const hasVariants = activeVariants.length > 0;

  const activeBundle: BundleConfig | null =
    product.bundle_config?.enabled
      ? product.bundle_config
      : isPhotobooth || unitFromDb === 'strip'
        ? {
            enabled: true,
            min_qty: 3,
            bundle_price_internal:
              Number(product.price_internal ?? product.price ?? 10000) * 2,
            bundle_price_public:
              Number(product.price_public ?? product.price_internal ?? product.price ?? 10000) * 2,
          }
        : null;

  const activeAddons: AddonConfigItem[] =
    Array.isArray(product.addons_config) && product.addons_config.length > 0
      ? product.addons_config
      : isPhotobooth
        ? [
            { label: 'Tambah Strip', price: 3000, unit: 'strip' },
            { label: 'Tambah Orang', price: 2000, unit: 'orang' },
          ]
        : [];

  const isPerUnitService =
    !isMerchProduct &&
    (unitFromDb === 'unit' ||
      unitFromDb === 'strip' ||
      isPhotobooth ||
      hasVariants ||
      productNameLower.includes('cuci ac') ||
      productNameLower.includes('instalasi ac'));

  const showQuantityInput =
    isMerchProduct || isPerUnitService || Boolean(activeBundle?.enabled);
  const quantityUnitLabel =
    unitFromDb === 'strip' || isPhotobooth
      ? 'strip'
      : productNameLower.includes('instalasi')
        ? 'titik'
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
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addonCounts, setAddonCounts] = useState<Record<number, number>>({});
  const [paymentMethod, setPaymentMethod] = useState<'qris' | 'cash'>('qris');
  const [paymentScheme, setPaymentScheme] = useState<'full' | 'dp'>('full');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const basePrice = Number(product.price ?? 0);
  const defaultInternal = Number(
    product.price_internal ?? product.harga_internal ?? basePrice
  );
  const defaultPublic = Number(
    product.price_public ?? product.harga_umum ?? defaultInternal
  );

  const selectedVariant = hasVariants ? activeVariants[selectedVariantIdx] || activeVariants[0] : null;
  const unitPrice = selectedVariant
    ? customerType === 'Internal Sekolah'
      ? Number(selectedVariant.price_internal)
      : Number(selectedVariant.price_public)
    : customerType === 'Internal Sekolah'
      ? defaultInternal
      : defaultPublic;

  // Hitung Bundling dari pengaturan Admin
  const normalSubtotal = showQuantityInput ? unitPrice * quantity : unitPrice;
  const bundleMinQty = activeBundle?.enabled ? Math.max(2, Number(activeBundle.min_qty)) : 0;
  const bundleUnitPrice = activeBundle?.enabled
    ? customerType === 'Internal Sekolah'
      ? Number(activeBundle.bundle_price_internal)
      : Number(activeBundle.bundle_price_public)
    : 0;
  const bundleCount =
    activeBundle?.enabled && bundleMinQty > 0 ? Math.floor(quantity / bundleMinQty) : 0;
  const remainderQty =
    activeBundle?.enabled && bundleMinQty > 0 ? quantity % bundleMinQty : quantity;

  const baseCalculatedPrice =
    activeBundle?.enabled && bundleCount > 0
      ? bundleCount * bundleUnitPrice + remainderQty * unitPrice
      : normalSubtotal;

  const addonsTotalCost = activeAddons.reduce((sum, item, idx) => {
    const qty = addonCounts[idx] || 0;
    return sum + qty * Number(item.price || 0);
  }, 0);

  const totalPrice = baseCalculatedPrice + addonsTotalCost;
  const bundleDiscount = Math.max(0, normalSubtotal - baseCalculatedPrice);
  const payableNow = paymentScheme === 'dp' ? Math.ceil(totalPrice * 0.5) : totalPrice;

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

  const handleDateChange = (val: string) => {
    setBookingDate(val);
    if (!val || !isPhotobooth) {
      setIsHolidayDate(false);
      return;
    }

    const [year, month, day] = val.split('-').map(Number);
    const chosenDate = new Date(year, month - 1, day);
    const dayOfWeek = chosenDate.getDay();
    setIsHolidayDate(dayOfWeek === 0 || dayOfWeek === 6);
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const sanitizeAlphaOnly = (raw: string) =>
    raw.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ' -]/g, '');
  const sanitizeDigitsOnly = (raw: string) => raw.replace(/[^0-9]/g, '');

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
      const variantTag = selectedVariant ? ` [Jenis: ${selectedVariant.label}]` : '';
      const bundleTag =
        bundleCount > 0
          ? ` [Paket Bundling ${bundleCount}x${bundleMinQty} ${quantityUnitLabel} - Hemat Rp ${bundleDiscount.toLocaleString('id-ID')}]`
          : '';

      const chosenAddons = activeAddons
        .map((item, idx) => {
          const count = addonCounts[idx] || 0;
          return count > 0
            ? `+${count} ${item.unit} ${item.label} (@Rp ${Number(item.price).toLocaleString('id-ID')})`
            : null;
        })
        .filter(Boolean);
      const addOnTag = chosenAddons.length > 0 ? ` | Add-on: ${chosenAddons.join(', ')}` : '';
      const paymentTag = isPhotobooth
        ? ` | Bayar: ${paymentMethod.toUpperCase()} (${paymentScheme === 'dp' ? `DP 50% Rp ${payableNow.toLocaleString('id-ID')}` : 'Lunas'})`
        : '';

      const formattedSlot = isPhotobooth
        ? `Studio TAV: ${timeSlot}${variantTag}${qtyText}${bundleTag}${addOnTag}${paymentTag}`
        : isMerchProduct
          ? `Ambil: ${timeSlot}${variantTag}${qtyText}${bundleTag}${addOnTag}${notes ? ` - ${notes}` : ''}`
          : `Layanan: ${timeSlot}${variantTag}${qtyText}${bundleTag}${addOnTag}${notes ? ` - ${notes}` : ''}`;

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

          {/* Nama Lengkap & Nomor WhatsApp */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nama Lengkap (Huruf Saja)
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Budi Santoso"
                value={customerName}
                onBeforeInput={(e) => {
                  const ev = e as unknown as { data?: string; preventDefault: () => void };
                  if (ev.data && /[^A-Za-zÀ-ÖØ-öø-ÿ' -]/.test(ev.data)) {
                    ev.preventDefault();
                  }
                }}
                onChange={(e) => setCustomerName(sanitizeAlphaOnly(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Nomor WhatsApp (Angka Saja)
              </label>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                required
                placeholder="081234567890"
                value={customerPhone}
                onBeforeInput={(e) => {
                  const ev = e as unknown as { data?: string; preventDefault: () => void };
                  if (ev.data && /[^0-9]/.test(ev.data)) {
                    ev.preventDefault();
                  }
                }}
                onChange={(e) => setCustomerPhone(sanitizeDigitsOnly(e.target.value))}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Pilihan Jenis / Varian Layanan (Dinamis dari Admin, contoh: Cuci AC 1 PK vs 1/2 - 2 PK) */}
          {hasVariants && (
            <div className="rounded-xl border border-orange-100 bg-orange-50/40 p-3">
              <label className="mb-1.5 block text-xs font-semibold text-slate-800">
                Pilih Jenis / Paket Layanan
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeVariants.map((variant, idx) => {
                  const vPrice =
                    customerType === 'Internal Sekolah'
                      ? Number(variant.price_internal)
                      : Number(variant.price_public);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition ${
                        selectedVariantIdx === idx
                          ? 'border-orange-600 bg-orange-600 text-white shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="block text-xs font-bold">{variant.label}</span>
                      <span
                        className={`mt-0.5 block text-[11px] font-semibold ${
                          selectedVariantIdx === idx ? 'text-orange-100' : 'text-orange-600'
                        }`}
                      >
                        Rp {vPrice.toLocaleString('id-ID')} / {quantityUnitLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Jumlah Pesanan & Info Paket Bundling */}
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
              {activeBundle?.enabled && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-medium text-slate-600">
                    Paket Bundling:{' '}
                    <strong>
                      {bundleMinQty} {quantityUnitLabel} = Rp{' '}
                      {bundleUnitPrice.toLocaleString('id-ID')}
                    </strong>
                  </span>
                  {bundleDiscount > 0 ? (
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-bold text-emerald-700">
                      Hemat Rp {bundleDiscount.toLocaleString('id-ID')}!
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setQuantity(bundleMinQty)}
                      className="font-semibold text-orange-600 underline hover:text-orange-700"
                    >
                      Pilih {bundleMinQty} {quantityUnitLabel} (Rp{' '}
                      {bundleUnitPrice.toLocaleString('id-ID')})
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Add-on Dinamis dari Admin */}
          {activeAddons.length > 0 && (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <span className="block text-xs font-bold text-slate-800">
                Tambahan (Add-on)
              </span>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {activeAddons.map((addon, idx) => (
                  <div key={idx}>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700">
                        {addon.label}
                      </label>
                      <span className="text-[11px] font-semibold text-orange-600">
                        +Rp {Number(addon.price).toLocaleString('id-ID')} / {addon.unit}
                      </span>
                    </div>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={addonCounts[idx] || 0}
                      onChange={(e) =>
                        setAddonCounts((prev) => ({
                          ...prev,
                          [idx]: Math.max(0, Number(e.target.value)),
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                ))}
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