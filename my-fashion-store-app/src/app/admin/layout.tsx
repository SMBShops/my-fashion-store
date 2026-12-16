import AdminSidebar from "@/components/AdminSidebar";
import AdminAccessGuard from "@/components/AdminAccessGuard";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminAccessGuard>
      <div className="min-h-screen bg-[#fffaf4] md:flex">
        <AdminSidebar />

        <main className="min-w-0 flex-1 p-4 md:p-8">
          {children}
        </main>
      </div>
    </AdminAccessGuard>
  );
}