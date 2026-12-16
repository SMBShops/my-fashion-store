"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type AdminRole =
  | "super_admin"
  | "manager"
  | "order_manager"
  | "product_manager";

const allMenuItems = [
  { name: "Dashboard", href: "/admin/dashboard", icon: "📊" },
  { name: "Products", href: "/admin/products", icon: "📦" },
  { name: "Categories", href: "/admin/categories", icon: "📁" },
  { name: "Orders", href: "/admin/orders", icon: "🛒" },
  { name: "User & Role Management", href: "/admin/users", icon: "👥" },
  { name: "Activity Logs", href: "/admin/activity-logs", icon: "📋" },
  { name: "Homepage Settings", href: "/admin/homepage", icon: "🏠" },
  { name: "Store Settings", href: "/admin/settings", icon: "⚙️" },
  { name: "App Management", href: "/admin/app-management", icon: "📲" },
];

const roleMenus: Record<AdminRole, string[]> = {
  super_admin: allMenuItems.map((item) => item.href),

  manager: [
    "/admin/dashboard",
    "/admin/products",
    "/admin/categories",
    "/admin/orders",
  ],

  order_manager: [
    "/admin/dashboard",
    "/admin/orders",
  ],

  product_manager: [
    "/admin/dashboard",
    "/admin/products",
    "/admin/categories",
  ],
};

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [role, setRole] = useState<AdminRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadRole() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!active) return;

      if (error || !data?.role) {
        setLoading(false);
        return;
      }

      setRole(data.role as AdminRole);
      setLoading(false);
    }

    loadRole();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    setLoggingOut(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Logout failed: " + error.message);
      setLoggingOut(false);
      return;
    }

    router.push("/login");
    router.refresh();
  }

  const visibleItems = role
    ? allMenuItems.filter((item) =>
        roleMenus[role]?.some((href) => item.href === href)
      )
    : [];

  return (
    <aside className="w-full md:w-64 md:min-h-screen bg-[#f3e5d3] border-r border-[#d8c1a5] p-4 flex flex-col">
      <div className="mb-7">
        <h2 className="text-xl font-bold text-[#4b2e1e]">
          SMB Shops
        </h2>

        <p className="text-sm text-[#80634c] mt-1">
          Enterprise Admin Panel
        </p>

        <p className="mt-2 text-xs font-semibold text-[#8b5e3c]">
          {role
            ? role.replaceAll("_", " ").toUpperCase()
            : loading
              ? "Loading permissions..."
              : "Role unavailable"}
        </p>
      </div>

      <nav className="flex flex-col gap-2">
        {visibleItems.map((item) => {
          const active =
            pathname === item.href ||
            pathname.startsWith(item.href + "/");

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
          disabled={loggingOut}
          className="w-full rounded-lg bg-[#5b3024] px-4 py-3 text-white font-semibold hover:bg-[#432219] disabled:opacity-60"
        >
          {loggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>
    </aside>
  );
}