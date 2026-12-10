import Navbar from '@/components/public/Navbar';

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-100 bg-slate-50 py-8">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-slate-500 sm:px-6">
          &copy; {new Date().getFullYear()} Unit Produksi Teknik Audio Video (TAV). Hak Cipta Dilindungi.
        </div>
      </footer>
    </div>
  );
}