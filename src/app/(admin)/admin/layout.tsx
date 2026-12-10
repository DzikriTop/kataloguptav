import AdminSidebar from '@/components/admin/Sidebar';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50 lg:flex-row">
      <AdminSidebar />
      <main className="flex-1">{children}</main>
    </div>
  );
}