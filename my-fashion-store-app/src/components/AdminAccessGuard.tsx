"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AdminRole =
  | "super_admin"
  | "manager"
  | "order_manager"
  | "product_manager";

const permissions: Record<AdminRole, string[]> = {
  super_admin: ["/admin"],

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

export default function AdminAccessGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [role, setRole] = useState<AdminRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      const supabase = createClient();

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!active) return;

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!active) return;

      if (roleError || !data?.role) {
        setError("Your account does not have an admin role.");
        setLoading(false);
        return;
      }

      setRole(data.role as AdminRole);
      setLoading(false);
    }

    checkAccess();

    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fffaf4]">
        <p className="font-semibold text-[#80634c]">
          Checking admin permissions...
        </p>
      </div>
    );
  }

  if (error || !role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fffaf4] p-5">
        <div className="max-w-md rounded-xl border border-red-200 bg-white p-7 text-center">
          <h2 className="text-xl font-bold text-red-700">
            Access Denied
          </h2>
          <p className="mt-3 text-sm text-gray-600">
            {error || "You do not have permission to access this page."}
          </p>
          <button
            onClick={() => router.replace("/login")}
            className="mt-5 rounded-lg bg-[#8b5e3c] px-5 py-3 text-white"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  const allowed = permissions[role].some((basePath) => {
    if (basePath === "/admin") return true;

    return (
      pathname === basePath ||
      pathname.startsWith(basePath + "/")
    );
  });

  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fffaf4] p-5">
        <div className="max-w-md rounded-xl border border-red-200 bg-white p-7 text-center">
          <h2 className="text-xl font-bold text-red-700">
            Access Denied
          </h2>
          <p className="mt-3 text-sm text-gray-600">
            Your current role does not have permission to access this section.
          </p>
          <button
            onClick={() => router.replace("/admin/dashboard")}
            className="mt-5 rounded-lg bg-[#8b5e3c] px-5 py-3 text-white"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}