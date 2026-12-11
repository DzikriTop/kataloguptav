'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { X, Loader2, Upload, Image as ImageIcon } from 'lucide-react';

// Struktur data produk atau jasa yang dikelola oleh admin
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
}

// Props untuk komponen modal form tambah/edit produk
interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
  onSuccess?: () => void | Promise<void>;
  initialData?: AdminProductItem | null;
  editingProduct?: AdminProductItem | null;
}

// Komponen utama modal form tambah & edit produk/jasa di halaman admin
export default function ProductFormModal({
  isOpen,
  onClose,
  onSaved,
  onSuccess,
  initialData,
  editingProduct,
}: ProductFormModalProps) {
  // Inisialisasi client Supabase sisi browser
  const [supabase] = useState(() => createClient());
  const activeItem = editingProduct ?? initialData ?? null;

  // State input form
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

  // State proses simpan dan pesan error
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sinkronisasi nilai awal form setiap kali modal dibuka atau data edit berubah
  useEffect(() => {
    if (activeItem) {
      setName(activeItem.name || '');
      const divName = activeItem.division || 'Dokumentasi';
      setDivision(divName);

      // Tentukan kategori produk vs jasa berdasarkan nilai tersimpan atau nama divisi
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
    } else {
      // Reset ke nilai default untuk tambah item baru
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
      setErrorMsg(null);
    }
  }, [activeItem, isOpen]);

  // Menangani pemilihan file gambar dari perangkat pengguna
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

  // Mengunggah file gambar ke bucket Supabase Storage dan mengembalikan public URL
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
      // Lanjut coba bucket berikutnya hanya jika error-nya "Bucket not found"
      if (!uploadError.message.toLowerCase().includes('bucket not found')) {
        break;
      }
    }

    throw new Error(
      `Gagal mengunggah foto produk: ${lastError}. Pastikan bucket "product-images" (Public) sudah dibuat di Supabase Storage.`
    );
  };

  // Jangan render apapun jika modal sedang tertutup
  if (!isOpen) return null;

  // Membuat slug unik dari nama produk/jasa
  const generateSlug = (text: string) => {
    const baseSlug = text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-');
    const suffix = Math.floor(100 + Math.random() * 900);
    return `${baseSlug || 'item'}-${suffix}`;
  };

  // Menyimpan data produk atau jasa baru/perubahan ke Supabase
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!name.trim()) {
      setErrorMsg('Nama produk atau layanan wajib diisi.');
      return;
    }

    setSaving(true);
    setErrorMsg(null);

    try {
      const parsedInternal = Number(priceInternal) || 0;
      const parsedPublic = Number(pricePublic) || parsedInternal;

      // Unggah file baru jika user memilih file gambar dari perangkat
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
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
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

        {/* Form Input */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-sm">
          {/* Kategori Utama (Produk vs Jasa) */}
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
              placeholder="Contoh: Photobooth 1 Strip / Ganci Akrilik / Sewa Sound"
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
                <option value="strip">Per Strip (misal: Photobooth 12rb/strip)</option>
                <option value="unit">Per Unit (misal: Cuci AC / Pasang CCTV)</option>
                <option value="pcs">Produk Fisik / Merch (per pcs)</option>
              </select>
            </div>
          </div>

          {/* Harga Internal & Umum */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Harga Internal Sekolah (Rp)
              </label>
              <input
                type="number"
                min={0}
                required
                placeholder="12000"
                value={priceInternal}
                onChange={(e) => setPriceInternal(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Harga Masyarakat Umum (Rp)
              </label>
              <input
                type="number"
                min={0}
                required
                placeholder="15000"
                value={pricePublic}
                onChange={(e) => setPricePublic(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-orange-500 focus:outline-none"
            />
          </div>
          </div>

          {/* Upload File Foto Produk / Layanan */}
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Foto Produk / Layanan
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-4 text-center transition hover:border-orange-500 hover:bg-orange-50/40">
              {imagePreview ? (
                <div className="w-full space-y-2">
                  <img
                    src={imagePreview}
                    alt="Pratinjau foto"
                    className="mx-auto h-32 w-auto rounded-lg object-cover shadow-2xs"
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
              rows={3}
              placeholder="Jelaskan spesifikasi, fasilitas yang didapat, atau ketentuan pesanan..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:border-orange-500 focus:outline-none"
            />
          </div>

          {/* Status Ketersediaan */}
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
            />
            Tersedia untuk dipesan (Aktif di katalog)
          </label>

          {/* Pesan Error */}
          {errorMsg && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">
              {errorMsg}
            </p>
          )}

          {/* Tombol Aksi */}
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