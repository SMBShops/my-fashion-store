"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const menuItems = [
  { name: "Dashboard", href: "/admin/dashboard", icon: "📊" },
  { name: "Products", href: "/admin/products", icon: "📦" },
  { name: "Categories", href: "/admin/categories", icon: "📁" },
  { name: "Orders", href: "/admin/orders", icon: "🛒" },
  { name: "Store Settings", href: "/admin/settings", icon: "⚙️" },
];

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Logout failed: " + error.message);
      setLoading(false);
      return;
    }

    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="w-full md:w-64 md:min-h-screen bg-[#f3e5d3] border-r border-[#d8c1a5] p-4 flex flex-col">
      <div className="mb-7">
        <h2 className="text-xl font-bold text-[#4b2e1e]">
          My Fashion Store
        </h2>
        <p className="text-sm text-[#80634c] mt-1">
          Admin Panel
        </p>
      </div>

      <nav className="flex flex-col gap-2">
        {menuItems.map((item) => {
          const active = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-4 py-3 font-medium transition ${
                active
                  ? "bg-[#8b5e3c] text-white"
                  : "text-[#4b2e1e] hover:bg-[#e5d1ba]"
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-6 md:mt-auto md:pt-8">
        <button
          onClick={handleLogout}
          disabled={loading}
          className="w-full rounded-lg bg-[#5b3024] px-4 py-3 text-white font-semibold hover:bg-[#432219] disabled:opacity-60"
        >
          {loading ? "Logging out..." : "Logout"}
        </button>
      </div>
    </aside>
  );
}