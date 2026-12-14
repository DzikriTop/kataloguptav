'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

export default function Navbar() {
  const [supabase] = useState(() => createClient());
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getUser().then(({ data }) => {
      if (mounted) {
        setIsAdminLoggedIn(Boolean(data.user));
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setIsAdminLoggedIn(Boolean(session?.user));
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <img
              src="/images/logo53.png"
              alt="Logo Sekolah"
              className="h-8 w-8 object-contain sm:h-9 sm:w-9"
            />
            <span className="h-5 w-px bg-slate-200" />
            <img
              src="/images/TAV.png"
              alt="Logo Unit Produksi TAV"
              className="h-8 w-8 object-contain sm:h-9 sm:w-9"
            />
            <span className="h-5 w-px bg-slate-200" />
            <img
              src="/images/up.png"
              alt="Logo Unit Produksi TAV"
              className="h-8 w-8 object-contain sm:h-9 sm:w-9"
            />
          </div>

          <div className="hidden sm:block">
            <span className="block text-sm font-bold tracking-tight text-slate-900">
              Unit Produksi TAV
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              Teknik Audio Video
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-5">
          <Link
            href="/#divisi"
            className="text-sm font-medium text-slate-600 transition hover:text-orange-600"
          >
            Layanan
          </Link>

          <Link
            href="/cek-pesanan"
            className="text-sm font-medium text-slate-600 transition hover:text-orange-600"
          >
            Cek Pesanan
          </Link>

          {/* Tombol Admin disembunyikan dari pengunjung umum, hanya muncul jika sudah login */}
          {/* {isAdminLoggedIn && (
            <Link
              href="/admin"
              className="rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-semibold text-orange-700 transition hover:bg-orange-100"
            >
              Panel Admin
            </Link>
          )} */}
        </nav>
      </div>
    </header>
  );
}