'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { LayoutDashboard, Package, CalendarCheck, LogOut, ExternalLink } from 'lucide-react';

const MENU_ITEMS = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Manajemen Produk', href: '/admin/produk', icon: Package },
  { name: 'Manajemen Booking', href: '/admin/booking', icon: CalendarCheck },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <aside className="flex w-full flex-col justify-between border-b border-slate-200 bg-white lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
      <div>
             {/* Brand dengan 2 Logo */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-1.5">
            <img
              src="/images/logo53.png"
              alt="Logo Sekolah"
              className="h-8 w-8 object-contain"
            />
            <img
              src="/images/up.png"
              alt="Logo UP"
              className="h-8 w-8 object-contain"
            />
          </div>
          <div>
            <span className="block text-sm font-bold text-slate-900">Admin UP TAV</span>
            <span className="block text-[11px] text-slate-500">Control Panel</span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex gap-2 overflow-x-auto p-4 lg:flex-col lg:gap-1">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-orange-50 hover:text-orange-600'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Actions */}
      <div className="hidden space-y-2 border-t border-slate-100 p-4 lg:block">
        <Link
          href="/"
          target="_blank"
          className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
        >
          <ExternalLink className="h-4 w-4" />
          Lihat Web Publik
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" />
          Keluar (Logout)
        </button>
      </div>
    </aside>
  );
}