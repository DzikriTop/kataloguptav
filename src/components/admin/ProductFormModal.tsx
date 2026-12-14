'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { X, Loader2, Upload, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';

export interface ServiceVariantOption {
  label: string;
  price_internal: number;
  price_public: number;
}

export interface BundleConfig {
  enabled: boolean;
  min_qty: number;
  bundle_price_internal: number;
  bundle_price_public: number;
  label?: string;
}

export interface AddonConfigItem {
  label: string;
  price: number;
  unit: string;
}

export interface AdminProductItem {
  id?: string;
  name: string;
  slug?: string;
  division: string;
  item_category?: 'produk' | 'jasa' | string | null;
  pricing_unit?: 'paket' | 'strip' | 'unit' | 'pcs' | string | null;
  description?: string | null;
  price?: number;
  duration_info?: string | null;
  price_internal?: number;
  price_public?: number;
  image_url?: string | null;
  is_available?: boolean;
  service_variants?: ServiceVariantOption[] | null;
  bundle_config?: BundleConfig | null;
  addons_config?: AddonConfigItem[] | null;
}

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
  onSuccess?: () => void | Promise<void>;
  initialData?: AdminProductItem | null;
  editingProduct?: AdminProductItem | null;
}

export default function ProductFormModal({
  isOpen,
  onClose,
  onSaved,
  onSuccess,
  initialData,
  editingProduct,
}: ProductFormModalProps) {
  const [supabase] = useState(() => createClient());
  const activeItem = editingProduct ?? initialData ?? null;

  const [name, setName] = useState('');
  const [division, setDivision] = useState('Dokumentasi');
  const [itemCategory, setItemCategory] = useState<'produk' | 'jasa'>('jasa');
  const [pricingUnit, setPricingUnit] = useState('paket');
  const [description, setDescription] = useState('');
  const [priceInternal, setPriceInternal] = useState('');
  const [pricePublic, setPricePublic] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [isAvailable, setIsAvailable] = useState(true);

  // State dinamis untuk Pilihan Jenis/Varian Layanan (contoh: Cuci AC 1 PK vs 1/2 - 2 PK)
  const [hasVariants, setHasVariants] = useState(false);
  const [variants, setVariants] = useState<ServiceVariantOption[]>([
    { label: '', price_internal: 0, price_public: 0 },
  ]);

  // State dinamis untuk Paket Bundling (contoh: Beli 3 strip = Rp 20.000)
  const [hasBundle, setHasBundle] = useState(false);
  const [bundleMinQty, setBundleMinQty] = useState('3');
  const [bundlePriceInternal, setBundlePriceInternal] = useState('');
  const [bundlePricePublic, setBundlePricePublic] = useState('');
  const [bundleLabel, setBundleLabel] = useState('');

  // State dinamis untuk Add-on / Tambahan (contoh: Tambah Strip +3000, Tambah Orang +2000)
  const [hasAddons, setHasAddons] = useState(false);
  const [addons, setAddons] = useState<AddonConfigItem[]>([
    { label: '', price: 0, unit: 'item' },
  ]);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (activeItem) {
      setName(activeItem.name || '');
      const divName = activeItem.division || 'Dokumentasi';
      setDivision(divName);

      const inferredCategory: 'produk' | 'jasa' =
        activeItem.item_category === 'produk' ||
        activeItem.item_category === 'jasa'
          ? activeItem.item_category
          : divName.toLowerCase() === 'produk'
            ? 'produk'
            : 'jasa';

      setItemCategory(inferredCategory);
      setPricingUnit(
        activeItem.pricing_unit || (inferredCategory === 'produk' ? 'pcs' : 'paket')
      );
      setDescription(activeItem.description || '');

      const fallbackPrice = Number(activeItem.price ?? 0);
      setPriceInternal(
        String(
          activeItem.price_internal !== undefined
            ? activeItem.price_internal
            : fallbackPrice
        )
      );
      setPricePublic(
        String(
          activeItem.price_public !== undefined
            ? activeItem.price_public
            : fallbackPrice
        )
      );
      setImageUrl(activeItem.image_url || '');
      setImageFile(null);
      setImagePreview(activeItem.image_url || '');
      setIsAvailable(activeItem.is_available ?? true);

      // Load Varian Layanan
      const savedVariants = Array.isArray(activeItem.service_variants)
        ? activeItem.service_variants
        : [];
      if (savedVariants.length > 0) {
        setHasVariants(true);
        setVariants(savedVariants);
      } else {
        setHasVariants(false);
        setVariants([{ label: '', price_internal: 0, price_public: 0 }]);
      }

      // Load Bundling
      if (activeItem.bundle_config?.enabled) {
        setHasBundle(true);
        setBundleMinQty(String(activeItem.bundle_config.min_qty || 3));
        setBundlePriceInternal(
          String(activeItem.bundle_config.bundle_price_internal || '')
        );
        setBundlePricePublic(
          String(activeItem.bundle_config.bundle_price_public || '')
        );
        setBundleLabel(activeItem.bundle_config.label || '');
      } else {
        setHasBundle(false);
        setBundleMinQty('3');
        setBundlePriceInternal('');
        setBundlePricePublic('');
        setBundleLabel('');
      }

      // Load Add-ons
      const savedAddons = Array.isArray(activeItem.addons_config)
        ? activeItem.addons_config
        : [];
      if (savedAddons.length > 0) {
        setHasAddons(true);
        setAddons(savedAddons);
      } else {
        setHasAddons(false);
        setAddons([{ label: '', price: 0, unit: 'item' }]);
      }
    } else {
      setName('');
      setDivision('Dokumentasi');
      setItemCategory('jasa');
      setPricingUnit('paket');
      setDescription('');
      setPriceInternal('');
      setPricePublic('');
      setImageUrl('');
      setImageFile(null);
      setImagePreview('');
      setIsAvailable(true);
      setHasVariants(false);
      setVariants([{ label: '', price_internal: 0, price_public: 0 }]);
      setHasBundle(false);
      setBundleMinQty('3');
      setBundlePriceInternal('');
      setBundlePricePublic('');
      setBundleLabel('');
      setHasAddons(false);
      setAddons([{ label: '', price: 0, unit: 'item' }]);
      setErrorMsg(null);
    }
  }, [activeItem, isOpen]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('File harus berupa gambar (JPG, PNG, atau WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Ukuran gambar maksimal 5 MB.');
      return;
    }

    setErrorMsg(null);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const uploadProductImage = async (file: File): Promise<string> => {
    const fileExt = file.name.split('.').pop() || 'png';
    const fileName = `product-${Date.now()}-${Math.floor(100 + Math.random() * 900)}.${fileExt}`;
    const candidateBuckets = ['product-images', 'products', 'images'];

    let lastError = 'Bucket penyimpanan gambar belum dibuat di Supabase Storage.';

    for (const bucketName of candidateBuckets) {
      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(fileName, file, { upsert: true });

      if (!uploadError) {
        const { data } = supabase.storage
          .from(bucketName)
          .getPublicUrl(fileName);
        return data.publicUrl;
      }

      lastError = uploadError.message;
      if (!uploadError.message.toLowerCase().includes('bucket not found')) {
        break;
      }
    }

    throw new Error(
      `Gagal mengunggah foto produk: ${lastError}. Pastikan bucket "product-images" (Public) sudah dibuat di Supabase Storage.`
    );
  };

  if (!isOpen) return null;

  const generateSlug = (text: string) => {
    const baseSlug = text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-');
    const suffix = Math.floor(100 + Math.random() * 900);
    return `${baseSlug || 'item'}-${suffix}`;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!name.trim()) {
      setErrorMsg('Nama produk atau layanan wajib diisi.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);

    try {
      const cleanedVariants = hasVariants
        ? variants
            .filter((v) => v.label.trim() !== '')
            .map((v) => ({
              label: v.label.trim(),
              price_internal: Number(v.price_internal) || 0,
              price_public: Number(v.price_public) || Number(v.price_internal) || 0,
            }))
        : [];

      const parsedInternal =
        cleanedVariants.length > 0 && !Number(priceInternal)
          ? cleanedVariants[0].price_internal
          : Number(priceInternal) || 0;
      const parsedPublic =
        cleanedVariants.length > 0 && !Number(pricePublic)
          ? cleanedVariants[0].price_public
          : Number(pricePublic) || parsedInternal;

      const cleanedBundle: BundleConfig | null = hasBundle
        ? {
            enabled: true,
            min_qty: Math.max(2, Number(bundleMinQty) || 3),
            bundle_price_internal: Number(bundlePriceInternal) || 0,
            bundle_price_public:
              Number(bundlePricePublic) || Number(bundlePriceInternal) || 0,
            label: bundleLabel.trim() || undefined,
          }
        : null;

      const cleanedAddons = hasAddons
        ? addons
            .filter((a) => a.label.trim() !== '')
            .map((a) => ({
              label: a.label.trim(),
              price: Number(a.price) || 0,
              unit: a.unit.trim() || 'item',
            }))
        : [];

      let finalImageUrl = imageUrl.trim() || null;
      if (imageFile) {
        finalImageUrl = await uploadProductImage(imageFile);
      }

      const payload = {
        name: name.trim(),
        division,
        item_category: itemCategory,
        pricing_unit: pricingUnit,
        description: description.trim() || null,
        price: parsedInternal,
        price_internal: parsedInternal,
        price_public: parsedPublic,
        image_url: finalImageUrl,
        is_available: isAvailable,
        service_variants: cleanedVariants,
        bundle_config: cleanedBundle,
        addons_config: cleanedAddons,
      };

      if (activeItem?.id) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', activeItem.id);

        if (error) {
          throw new Error(error.message);
        }
      } else {
        const { error } = await supabase.from('products').insert({
          ...payload,
          slug: generateSlug(name),
        });

        if (error) {
          throw new Error(error.message);
        }
      }

      if (onSaved) onSaved();
      if (onSuccess) await onSuccess();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan data produk/jasa.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        {/* Header Modal */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-orange-600">
              Katalog Unit Produksi TAV
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              {activeItem?.id ? 'Edit Produk / Jasa' : 'Tambah Produk / Jasa Baru'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-sm">
          {/* Kategori Utama */}
          <div className="rounded-xl border border-orange-100 bg-orange-50/40 p-3">
            <label className="mb-1.5 block text-xs font-bold text-slate-800">
              Kategori Item (Produk atau Jasa) <span className="text-rose-600">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: 'jasa', label: 'Jasa / Sewa Layanan' },
                  { value: 'produk', label: 'Produk / Merch Fisik' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => {
                    setItemCategory(cat.value);
                    if (cat.value === 'produk') {
                      setDivision('Produk');
                      setPricingUnit('pcs');
                    } else {
                      if (division === 'Produk') {
                        setDivision('Dokumentasi');
                      }
                      setPricingUnit('paket');
                    }
                  }}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    itemCategory === cat.value
                      ? 'border-orange-600 bg-orange-600 text-white shadow-2xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Nama Produk / Jasa */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nama Produk / Layanan <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Cuci AC / Jasa Instalasi AC / Photobooth"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-orange-500 focus:outline-none"
            />
          </div>

          {/* Divisi & Jenis Satuan */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Divisi
              </label>
              <select
                value={division}
                onChange={(e) => {
                  const nextDiv = e.target.value;
                  setDivision(nextDiv);
                  if (nextDiv === 'Produk') {
                    setItemCategory('produk');
                    setPricingUnit('pcs');
                  } else if (itemCategory === 'produk') {
                    setItemCategory('jasa');
                    setPricingUnit('paket');
                  }
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-orange-500 focus:outline-none"
              >
                <option value="Dokumentasi">Dokumentasi</option>
                <option value="Sound System">Sound System</option>
                <option value="Produk">Produk (Merch / Ganci / Pin)</option>
                <option value="AC & CCTV">AC &amp; CCTV</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Jenis Hitungan &amp; Satuan
              </label>
              <select
                value={pricingUnit}
                onChange={(e) => setPricingUnit(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-orange-500 focus:outline-none"
              >
                <option value="paket">Jasa / Sewa Paket (1x acara)</option>
                <option value="strip">Per Strip (misal: Photobooth)</option>
                <option value="unit">Per Unit / Per Titik (misal: Cuci AC / Instalasi)</option>
                <option value="pcs">Produk Fisik / Merch (per pcs)</option>
              </select>
            </div>
          </div>

          {/* Harga Dasar */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Harga Dasar Internal Sekolah (Rp)
              </label>
              <input
                type="number"
                min={0}
                required={!hasVariants}
                placeholder="70000"
                value={priceInternal}
                onChange={(e) => setPriceInternal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Harga Dasar Masyarakat Umum (Rp)
              </label>
              <input
                type="number"
                min={0}
                required={!hasVariants}
                placeholder="70000"
                value={pricePublic}
                onChange={(e) => setPricePublic(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          {/* OPSI 1: PILIHAN JENIS LAYANAN / VARIAN (Misal Cuci AC 1 PK vs 1/2-2 PK) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <label className="flex cursor-pointer items-center justify-between">
              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Aktifkan Pilihan Jenis / Varian Layanan
                </span>
                <span className="block text-[11px] text-slate-500">
                  Contoh: &quot;Cuci AC 1 PK (Rp 70.000)&quot; dan &quot;Cuci AC 1/2 - 2 PK (Rp 80.000)&quot;
                </span>
              </div>
              <input
                type="checkbox"
                checked={hasVariants}
                onChange={(e) => setHasVariants(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
            </label>

            {hasVariants && (
              <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
                {variants.map((v, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 items-center gap-2 rounded-lg bg-white p-2 shadow-2xs"
                  >
                    <input
                      type="text"
                      placeholder="Nama varian (cth: Cuci AC 1 PK)"
                      value={v.label}
                      onChange={(e) => {
                        const copy = [...variants];
                        copy[idx].label = e.target.value;
                        setVariants(copy);
                      }}
                      className="col-span-5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Harga Internal"
                      value={v.price_internal || ''}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const copy = [...variants];
                        copy[idx].price_internal = val;
                        if (!copy[idx].price_public) copy[idx].price_public = val;
                        setVariants(copy);
                      }}
                      className="col-span-3 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Harga Umum"
                      value={v.price_public || ''}
                      onChange={(e) => {
                        const copy = [...variants];
                        copy[idx].price_public = Number(e.target.value);
                        setVariants(copy);
                      }}
                      className="col-span-3 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setVariants(variants.filter((_, i) => i !== idx))
                      }
                      disabled={variants.length <= 1}
                      className="col-span-1 flex justify-center text-rose-500 hover:text-rose-700 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setVariants([
                      ...variants,
                      { label: '', price_internal: 0, price_public: 0 },
                    ])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Pilihan Jenis Layanan
                </button>
              </div>
            )}
          </div>

          {/* OPSI 2: PAKET BUNDLING / DISKON GROSIR */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <label className="flex cursor-pointer items-center justify-between">
              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Aktifkan Paket Bundling / Diskon Jumlah
                </span>
                <span className="block text-[11px] text-slate-500">
                  Contoh: Beli 3 strip jadi Rp 20.000 (otomatis terhitung tiap kelipatannya)
                </span>
              </div>
              <input
                type="checkbox"
                checked={hasBundle}
                onChange={(e) => setHasBundle(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
            </label>

            {hasBundle && (
              <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-slate-200 pt-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Jumlah per Paket
                  </label>
                  <input
                    type="number"
                    min={2}
                    placeholder="3"
                    value={bundleMinQty}
                    onChange={(e) => setBundleMinQty(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Harga Paket Internal (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="20000"
                    value={bundlePriceInternal}
                    onChange={(e) => setBundlePriceInternal(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                    Harga Paket Umum (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="25000"
                    value={bundlePricePublic}
                    onChange={(e) => setBundlePricePublic(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* OPSI 3: TAMBAHAN / ADD-ON */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <label className="flex cursor-pointer items-center justify-between">
              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Aktifkan Opsi Tambahan (Add-on)
                </span>
                <span className="block text-[11px] text-slate-500">
                  Contoh: &quot;Tambah Strip (+Rp 3.000 / strip)&quot; atau &quot;Tambah Orang (+Rp 2.000 / orang)&quot;
                </span>
              </div>
              <input
                type="checkbox"
                checked={hasAddons}
                onChange={(e) => setHasAddons(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
              />
            </label>

            {hasAddons && (
              <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
                {addons.map((addon, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 items-center gap-2 rounded-lg bg-white p-2 shadow-2xs"
                  >
                    <input
                      type="text"
                      placeholder="Nama add-on (cth: Tambah Strip)"
                      value={addon.label}
                      onChange={(e) => {
                        const copy = [...addons];
                        copy[idx].label = e.target.value;
                        setAddons(copy);
                      }}
                      className="col-span-5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="Harga (cth: 3000)"
                      value={addon.price || ''}
                      onChange={(e) => {
                        const copy = [...addons];
                        copy[idx].price = Number(e.target.value);
                        setAddons(copy);
                      }}
                      className="col-span-3 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Satuan (cth: strip)"
                      value={addon.unit}
                      onChange={(e) => {
                        const copy = [...addons];
                        copy[idx].unit = e.target.value;
                        setAddons(copy);
                      }}
                      className="col-span-3 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-orange-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setAddons(addons.filter((_, i) => i !== idx))}
                      disabled={addons.length <= 1}
                      className="col-span-1 flex justify-center text-rose-500 hover:text-rose-700 disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setAddons([...addons, { label: '', price: 0, unit: 'item' }])
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Opsi Add-on
                </button>
              </div>
            )}
          </div>

          {/* Upload File Foto */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Foto / Poster Produk &amp; Layanan
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-4 text-center transition hover:border-orange-500 hover:bg-orange-50/40">
              {imagePreview ? (
                <div className="w-full space-y-2">
                  <img
                    src={imagePreview}
                    alt="Pratinjau foto"
                    className="mx-auto h-32 w-auto rounded-lg object-contain shadow-2xs"
                  />
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Klik untuk ganti file gambar (JPG/PNG/WebP)
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <Upload className="h-4 w-4 text-orange-600" />
                  <span>Pilih file gambar (JPG/PNG/WebP, maks. 5 MB)</span>
                </div>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Deskripsi */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Deskripsi Singkat
            </label>
            <textarea
              rows={2}
              placeholder="Jelaskan spesifikasi, fasilitas yang didapat, atau ketentuan pesanan..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
            />
            Tersedia untuk dipesan (Aktif di katalog)
          </label>

          {errorMsg && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Data
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}