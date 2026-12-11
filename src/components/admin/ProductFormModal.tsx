'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { X, Loader2 } from 'lucide-react';

export interface AdminProductItem {
  id?: string;
  name: string;
  slug?: string;
  division: string;
  pricing_unit?: 'paket' | 'strip' | 'unit' | 'pcs' | string | null;
  description?: string | null;
  price_internal: number;
  price_public: number;
  image_url?: string | null;
  is_available?: boolean;
}

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialData?: AdminProductItem | null;
}

export default function ProductFormModal({
  isOpen,
  onClose,
  onSaved,
  initialData,
}: ProductFormModalProps) {
  const [supabase] = useState(() => createClient());

  const [name, setName] = useState('');
  const [division, setDivision] = useState('Dokumentasi');
  const [pricingUnit, setPricingUnit] = useState('paket');
  const [description, setDescription] = useState('');
  const [priceInternal, setPriceInternal] = useState('');
  const [pricePublic, setPricePublic] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || '');
      setDivision(initialData.division || 'Dokumentasi');
      setPricingUnit(
        initialData.pricing_unit || (initialData.division === 'Produk' ? 'pcs' : 'paket')
      );
      setDescription(initialData.description || '');
      setPriceInternal(String(initialData.price_internal ?? ''));
      setPricePublic(String(initialData.price_public ?? ''));
      setImageUrl(initialData.image_url || '');
      setIsAvailable(initialData.is_available ?? true);
    } else {
      setName('');
      setDivision('Dokumentasi');
      setPricingUnit('paket');
      setDescription('');
      setPriceInternal('');
      setPricePublic('');
      setImageUrl('');
      setIsAvailable(true);
    }
    setErrorMsg(null);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const generateSlug = (text: string) =>
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-') +
    '-' +
    Math.floor(100 + Math.random() * 900);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    try {
      const payload = {
        name: name.trim(),
        division,
        pricing_unit: pricingUnit,
        description: description.trim() || null,
        price_internal: Number(priceInternal) || 0,
        price_public: Number(pricePublic) || 0,
        image_url: imageUrl.trim() || null,
        is_available: isAvailable,
      };

      if (initialData?.id) {
        const { error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', initialData.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('products').insert({
          ...payload,
          slug: generateSlug(name),
        });
        if (error) throw new Error(error.message);
      }

      onSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan data produk/jasa.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <h2 className="text-base font-bold text-slate-900">
            {initialData?.id ? 'Edit Layanan / Produk' : 'Tambah Layanan / Produk Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nama Layanan atau Produk
            </label>
            <input
              type="text"
              required
              placeholder="Misal: Photobooth Wisuda / Ganci Akrilik / Cuci AC"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
            />
          </div>

          {/* Pilihan Divisi & Jenis Satuan */}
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
                  setPricingUnit(nextDiv === 'Produk' ? 'pcs' : 'paket');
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
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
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
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              URL Gambar Produk / Layanan (Opsional)
            </label>
            <input
              type="text"
              placeholder="/images/nama-gambar.jpg atau https://..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Deskripsi Singkat
            </label>
            <textarea
              rows={3}
              placeholder="Jelaskan spesifikasi, fasilitas yang didapat, atau ketentuan pesanan..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-orange-500 focus:outline-none"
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
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{errorMsg}</p>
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