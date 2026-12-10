'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { DivisionType, Product } from '@/types/database';
import { X, Upload, Loader2 } from 'lucide-react';

const DIVISIONS: DivisionType[] = ['Dokumentasi', 'Sound System', 'Produk', 'AC & CCTV'];

export default function ProductFormModal({
  isOpen,
  onClose,
  onSuccess,
  editingProduct,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  editingProduct: Product | null;
}) {
  const supabase = createClient();

  const [name, setName] = useState('');
  const [division, setDivision] = useState<DivisionType>('Dokumentasi');
  const [price, setPrice] = useState('');
  const [durationInfo, setDurationInfo] = useState('');
  const [description, setDescription] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (editingProduct) {
      setName(editingProduct.name);
      setDivision(editingProduct.division);
      setPrice(String(editingProduct.price));
      setDurationInfo(editingProduct.duration_info || '');
      setDescription(editingProduct.description || '');
      setIsAvailable(editingProduct.is_available);
    } else {
      setName('');
      setDivision('Dokumentasi');
      setPrice('');
      setDurationInfo('');
      setDescription('');
      setIsAvailable(true);
    }
    setImageFile(null);
  }, [editingProduct, isOpen]);

  if (!isOpen) return null;

  const generateSlug = (text: string) => {
    const clean = text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const suffix = Math.floor(100 + Math.random() * 900);
    return `${clean}-${suffix}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    let imageUrl = editingProduct?.image_url || null;

    // Upload gambar jika admin memilih file baru
    if (imageFile) {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `products/${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('tav-assets')
        .upload(fileName, imageFile);

      if (uploadError) {
        alert('Gagal mengunggah gambar: ' + uploadError.message);
        setLoading(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('tav-assets')
        .getPublicUrl(fileName);

      imageUrl = publicUrlData.publicUrl;
    }

    const payload = {
      name,
      division,
      price: Number(price),
      duration_info: durationInfo || null,
      description: description || null,
      is_available: isAvailable,
      image_url: imageUrl,
      updated_at: new Date().toISOString(),
    };

    if (editingProduct) {
      const { error } = await supabase
        .from('products')
        .update(payload)
        .eq('id', editingProduct.id);

      if (error) alert('Gagal memperbarui produk: ' + error.message);
    } else {
      const { error } = await supabase.from('products').insert({
        ...payload,
        slug: generateSlug(name),
      });

      if (error) alert('Gagal menambah produk: ' + error.message);
    }

    setLoading(false);
    onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="text-xl font-bold text-slate-900">
          {editingProduct ? 'Edit Produk / Layanan' : 'Tambah Produk / Layanan Baru'}
        </h2>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nama Produk / Paket Layanan *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Paket Dokumentasi Wisuda Full Day"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Divisi *
              </label>
              <select
                value={division}
                onChange={(e) => setDivision(e.target.value as DivisionType)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              >
                {DIVISIONS.map((div) => (
                  <option key={div} value={div}>
                    {div}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Harga (Rp) *
              </label>
              <input
                type="number"
                required
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="250000"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Satuan / Durasi
              </label>
              <input
                type="text"
                value={durationInfo}
                onChange={(e) => setDurationInfo(e.target.value)}
                placeholder="Per Hari / Per Unit / Per Jam"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isAvailable}
                  onChange={(e) => setIsAvailable(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
                />
                Tersedia di Katalog Publik
              </label>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Foto Produk / Layanan
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs font-medium text-slate-600 transition hover:border-orange-500 hover:bg-orange-50/40">
              <Upload className="h-4 w-4 text-orange-600" />
              <span>{imageFile ? imageFile.name : 'Pilih file gambar (JPG/PNG/WebP)'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Deskripsi &amp; Spesifikasi
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan fasilitas yang didapat pelanggan..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-3 text-sm font-bold text-white shadow-lg shadow-orange-600/20 transition hover:bg-orange-700 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Menyimpan...' : 'Simpan Produk'}
          </button>
        </form>
      </div>
    </div>
  );
}