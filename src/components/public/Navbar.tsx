import Link from 'next/link';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Link href="/" className="flex items-center gap-3">
  <div className="flex items-center gap-2">
    <img
      src="/images/logo53.png"
      alt="Logo Sekolah"
      className="h-9 w-9 object-contain"
    />
    <span className="h-6 w-px bg-slate-200" />
    <img
      src="/images/up.png"
      alt="Logo Unit Produksi TAV"
      className="h-9 w-9 object-contain"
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
        </Link>

        <nav className="flex items-center gap-5">
          <Link
            href="/#divisi"
            className="text-sm font-medium text-slate-600 transition hover:text-orange-600"
          >
            Layanan
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-orange-600 hover:text-orange-600"
          >
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}
