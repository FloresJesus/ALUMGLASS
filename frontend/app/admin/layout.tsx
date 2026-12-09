import Sidebar from "@/components/admin/Sidebar";
//import Navbar from "@/components/admin/Navbar";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar />

      <div className="flex flex-1 flex-col">
        {/* <Navbar /> */}

        <main className="flex-1 p-6">
          {children}
        </main>
      </div>
    </div>
  );
}