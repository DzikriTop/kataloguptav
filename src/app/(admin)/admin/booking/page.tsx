'use client';

import { useEffect, useState, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Calendar, Clock, Phone, Search, CheckCircle2, Loader2 } from 'lucide-react';

interface BookingItem {
  id: string;
  booking_code: string;
  customer_name: string;
  customer_type: string;
  customer_phone: string;
  booking_date: string;
  time_slot: string;
  total_price: number;
  status: 'pending' | 'paid' | 'confirmed' | 'completed' | 'cancelled';
  products: {
    name: string;
    division: string;
  } | null;
}

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  paid: 'bg-blue-50 text-blue-700 border-blue-200',
  confirmed: 'bg-orange-50 text-orange-700 border-orange-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const DIVISIONS = ['ALL', 'Dokumentasi', 'Sound System', 'Produk', 'AC & CCTV'] as const;

export default function AdminBookingsPage() {
  const [supabase] = useState(() => createClient());
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filterDivision, setFilterDivision] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const fetchBookings = useCallback(async () => {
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
          products (
            name,
            division
          )
        `
        )
        .order('created_at', { ascending: false });

      if (error) {
        setErrorMsg(error.message);
        setBookings([]);
      } else {
        setBookings((data as unknown as BookingItem[]) || []);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data booking.');
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleStatusChange = async (bookingId: string, newStatus: string) => {
    setUpdatingId(bookingId);
    setErrorMsg(null);

    try {
      const { error } = await supabase
        .from('bookings')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', bookingId);

      if (error) {
        setErrorMsg('Gagal memperbarui status pesanan: ' + error.message);
      } else {
        setBookings((prev) =>
          prev.map((item) =>
            item.id === bookingId
              ? { ...item, status: newStatus as BookingItem['status'] }
              : item
          )
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat update status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteBooking = async (bookingId: string, bookingCode: string) => {
    const yakin = window.confirm(
      `Yakin ingin menghapus booking ${bookingCode}? Tindakan ini tidak bisa dibatalkan.`
    );
    if (!yakin) return;

    setDeletingId(bookingId);
    setErrorMsg(null);

    try {
      const { error } = await supabase.from('bookings').delete().eq('id', bookingId);

      if (error) {
        setErrorMsg('Gagal menghapus booking: ' + error.message);
      } else {
        setBookings((prev) => prev.filter((item) => item.id !== bookingId));
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Terjadi kesalahan saat menghapus booking.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredBookings = bookings.filter((item) => {
    const matchesDivision =
      filterDivision === 'ALL' || item.products?.division === filterDivision;
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      item.customer_name.toLowerCase().includes(query) ||
      item.booking_code.toLowerCase().includes(query);
    return matchesDivision && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-50/50 p-6 lg:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Manajemen Booking
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau jadwal pesanan, verifikasi pembayaran QRIS, dan perbarui status pengerjaan.
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      <div className="mb-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Cari kode booking / nama..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-4 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {DIVISIONS.map((div) => (
            <button
              key={div}
              type="button"
              onClick={() => setFilterDivision(div)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterDivision === div
                  ? 'bg-orange-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {div === 'ALL' ? 'Semua Divisi' : div}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-4">Kode &amp; Pemesan</th>
                <th className="px-5 py-4">Divisi &amp; Produk</th>
                <th className="px-5 py-4">Jadwal Booking</th>
                <th className="px-5 py-4">Total Biaya</th>
                <th className="px-5 py-4">Status Pembayaran</th>
                <th className="px-5 py-4 text-right">Ubah Status &amp; Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-orange-600" />
                    <span className="mt-2 block text-xs">Memuat data pesanan...</span>
                  </td>
                </tr>
              ) : filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    Tidak ada data booking yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => (
                  <tr key={booking.id} className="transition hover:bg-slate-50/80">
                    <td className="px-5 py-4">
                      <span className="inline-block rounded bg-orange-50 px-2 py-0.5 font-mono text-xs font-bold text-orange-700">
                        {booking.booking_code}
                      </span>
                      <div className="mt-1 font-semibold text-slate-900">
                        {booking.customer_name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                        <span>{booking.customer_type}</span>
                        <span>•</span>
                        <a
                          href={`https://wa.me/${booking.customer_phone.replace(/^0/, '62')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-emerald-600 hover:underline"
                        >
                          <Phone className="h-3 w-3" />
                          {booking.customer_phone}
                        </a>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs font-semibold text-orange-600">
                        {booking.products?.division || '-'}
                      </span>
                      <div className="font-medium text-slate-800">
                        {booking.products?.name || 'Produk Dihapus'}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1.5 text-slate-800">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          {new Date(booking.booking_date).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span>{booking.time_slot}</span>
                      </div>
                    </td>

                    <td className="px-5 py-4 font-semibold text-slate-900">
                      Rp {Number(booking.total_price).toLocaleString('id-ID')}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${
                          STATUS_STYLES[booking.status] || STATUS_STYLES.pending
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {booking.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <select
                          disabled={updatingId === booking.id || deletingId === booking.id}
                          value={booking.status}
                          onChange={(e) => handleStatusChange(booking.id, e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm focus:border-orange-500 focus:outline-none disabled:opacity-50"
                        >
                          <option value="pending">Pending (Menunggu Bayar)</option>
                          <option value="paid">Paid (Sudah Transfer QRIS)</option>
                          <option value="confirmed">Confirmed (Jadwal Dikunci)</option>
                          <option value="completed">Completed (Selesai)</option>
                          <option value="cancelled">Cancelled (Dibatalkan)</option>
                        </select>

                        <button
                          type="button"
                          disabled={deletingId === booking.id || updatingId === booking.id}
                          onClick={() => handleDeleteBooking(booking.id, booking.booking_code)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                        >
                          {deletingId === booking.id ? 'Menghapus...' : 'Hapus'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}