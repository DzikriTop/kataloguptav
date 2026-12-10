import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { Package, CalendarCheck, Clock, Wallet, ArrowRight } from 'lucide-react';

export default async function AdminDashboardPage() {
  const supabase = await createClient();

  // Ambil ringkasan data secara paralel
  const [
    { count: totalProducts },
    { count: totalBookings },
    { count: pendingBookings },
    { data: completedData },
  ] = await Promise.all([
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('bookings').select('*', { count: 'exact', head: true }),
    supabase
      .from('bookings')
      .select('*', { count: 'exact', head: true })
      .in('status', ['pending', 'paid']),
    supabase
      .from('bookings')
      .select('total_price')
      .in('status', ['confirmed', 'completed']),
  ]);

  const totalRevenue =
    completedData?.reduce((acc, row) => acc + Number(row.total_price || 0), 0) || 0;

  const stats = [
    {
      label: 'Total Produk / Layanan',
      value: totalProducts || 0,
      icon: Package,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Total Pesanan Masuk',
      value: totalBookings || 0,
      icon: CalendarCheck,
      color: 'bg-orange-50 text-orange-600',
    },
    {
      label: 'Perlu Konfirmasi',
      value: pendingBookings || 0,
      icon: Clock,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Estimasi Pendapatan',
      value: `Rp ${totalRevenue.toLocaleString('id-ID')}`,
      icon: Wallet,
      color: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard Overview</h1>
        <p className="mt-1 text-sm text-slate-500">
          Ringkasan aktivitas katalog dan pemesanan Unit Produksi TAV.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{stat.label}</span>
                <div className={`rounded-xl p-2.5 ${stat.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4 text-2xl font-extrabold text-slate-900">
                {stat.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
        <Link
          href="/admin/produk"
          className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-orange-500"
        >
          <div>
            <h3 className="font-bold text-slate-900 group-hover:text-orange-600">
              Kelola Katalog Produk &amp; Jasa
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Tambah layanan baru, perbarui harga, atau unggah foto dokumentasi terbaru.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-1 group-hover:text-orange-600" />
        </Link>

        <Link
          href="/admin/booking"
          className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-orange-500"
        >
          <div>
            <h3 className="font-bold text-slate-900 group-hover:text-orange-600">
              Verifikasi Booking &amp; QRIS
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Cek bukti pembayaran pelanggan dan ubah status jadwal menjadi Confirmed.
            </p>
          </div>
          <ArrowRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-1 group-hover:text-orange-600" />
        </Link>
      </div>
    </div>
  );
}
