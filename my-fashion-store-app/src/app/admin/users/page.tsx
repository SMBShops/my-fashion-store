"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type AdminRole =
  | "super_admin"
  | "manager"
  | "order_manager"
  | "product_manager"
  | "unassigned";

type AdminUser = {
  user_id: string;
  email: string;
  role: AdminRole;
};

const roleLabels: Record<AdminRole, string> = {
  super_admin: "Super Admin",
  manager: "Manager",
  order_manager: "Order Manager",
  product_manager: "Product Manager",
  unassigned: "No Role Assigned",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const supabase = createClient();

  async function loadUsers() {
    setLoading(true);
    setError("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      setError("Please login to access this page.");
      setLoading(false);
      return;
    }

    setCurrentUserId(user.id);

    const { data, error: rpcError } = await supabase.rpc(
      "admin_list_users"
    );

    if (rpcError) {
      setError(rpcError.message);
      setLoading(false);
      return;
    }

    setUsers((data || []) as AdminUser[]);
    setLoading(false);
  }

  async function updateRole(
    userId: string,
    newRole: AdminRole
  ) {
    if (userId === currentUserId) {
      setError("You cannot change your own role.");
      return;
    }

    if (newRole === "unassigned") {
      setError("Please select a valid role.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to assign ${roleLabels[newRole]}?`
    );

    if (!confirmed) return;

    setSavingUserId(userId);
    setError("");
    setSuccess("");

    const { error: updateError } = await supabase.rpc(
      "admin_update_user_role",
      {
        target_user_id: userId,
        new_role: newRole,
      }
    );

    if (updateError) {
      setError(updateError.message);
      setSavingUserId("");
      return;
    }

    setUsers((previous) =>
      previous.map((item) =>
        item.user_id === userId
          ? { ...item, role: newRole }
          : item
      )
    );

    setSuccess("User role updated successfully!");
    setSavingUserId("");
  }

  useEffect(() => {
    loadUsers();
  }, []);

  return (
    <div className="min-h-screen bg-[#faf7f2] p-4 md:p-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#4b2e1e]">
              User & Role Management
            </h1>

            <p className="mt-1 text-sm text-[#80634c]">
              Manage SMB Shops administrator permissions.
            </p>
          </div>

          <button
            onClick={loadUsers}
            disabled={loading}
            className="rounded-lg bg-[#8b5e3c] px-5 py-3 font-semibold text-white hover:bg-[#70482f] disabled:opacity-50"
          >
            {loading ? "Loading..." : "↻ Refresh Users"}
          </button>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-[#e5d1ba] bg-white p-4">
            <p className="text-sm text-gray-500">Total Users</p>
            <p className="mt-2 text-2xl font-bold text-[#4b2e1e]">
              {users.length}
            </p>
          </div>

          <div className="rounded-xl border border-[#e5d1ba] bg-white p-4">
            <p className="text-sm text-gray-500">Super Admins</p>
            <p className="mt-2 text-2xl font-bold text-[#4b2e1e]">
              {users.filter((u) => u.role === "super_admin").length}
            </p>
          </div>

          <div className="rounded-xl border border-[#e5d1ba] bg-white p-4">
            <p className="text-sm text-gray-500">Managers</p>
            <p className="mt-2 text-2xl font-bold text-[#4b2e1e]">
              {users.filter((u) => u.role === "manager").length}
            </p>
          </div>

          <div className="rounded-xl border border-[#e5d1ba] bg-white p-4">
            <p className="text-sm text-gray-500">Other Roles</p>
            <p className="mt-2 text-2xl font-bold text-[#4b2e1e]">
              {users.filter(
                (u) =>
                  u.role === "order_manager" ||
                  u.role === "product_manager"
              ).length}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-[#e5d1ba] bg-white shadow-sm">
          <div className="border-b border-[#e5d1ba] bg-[#f3e5d3] p-4">
            <h2 className="font-bold text-[#4b2e1e]">
              Administrator Accounts
            </h2>
          </div>

          {loading ? (
            <div className="p-10 text-center text-gray-500">
              Loading administrator accounts...
            </div>
          ) : error && users.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              Unable to load users. Check your Super Admin access.
            </div>
          ) : users.length === 0 ? (
            <div className="p-10 text-center text-gray-500">
              No users found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead className="bg-[#faf7f2] text-sm text-[#80634c]">
                  <tr>
                    <th className="p-4">Email Address</th>
                    <th className="p-4">Current Role</th>
                    <th className="p-4">Change Role</th>
                    <th className="p-4">Account</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((item) => (
                    <tr
                      key={item.user_id}
                      className="border-t border-[#eee2d4]"
                    >
                      <td className="p-4 font-medium text-[#4b2e1e]">
                        {item.email}
                      </td>

                      <td className="p-4">
                        <span className="rounded-full bg-[#f3e5d3] px-3 py-1 text-xs font-semibold text-[#70482f]">
                          {roleLabels[item.role]}
                        </span>
                      </td>

                      <td className="p-4">
                        {item.user_id === currentUserId ? (
                          <span className="text-sm text-gray-500">
                            Your account
                          </span>
                        ) : (
                          <select
                            value={item.role}
                            disabled={
                              savingUserId === item.user_id
                            }
                            onChange={(e) =>
                              updateRole(
                                item.user_id,
                                e.target.value as AdminRole
                              )
                            }
                            className="rounded-lg border border-[#d8c1a5] bg-white px-3 py-2 text-sm text-[#4b2e1e] disabled:opacity-50"
                          >
                            {item.role === "unassigned" && (
                              <option value="unassigned" disabled>
                                No Role Assigned
                              </option>
                            )}

                            <option value="super_admin">
                              Super Admin
                            </option>
                            <option value="manager">
                              Manager
                            </option>
                            <option value="order_manager">
                              Order Manager
                            </option>
                            <option value="product_manager">
                              Product Manager
                            </option>
                          </select>
                        )}

                        {savingUserId === item.user_id && (
                          <p className="mt-1 text-xs text-gray-500">
                            Saving...
                          </p>
                        )}
                      </td>

                      <td className="p-4">
                        <span className="text-xs font-semibold text-green-700">
                          Active User
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-5 rounded-xl border border-[#e5d1ba] bg-white p-4">
          <h3 className="font-bold text-[#4b2e1e]">
            Role Permissions
          </h3>

          <div className="mt-3 space-y-2 text-sm text-[#80634c]">
            <p>👑 Super Admin — Full system access</p>
            <p>🛠️ Manager — Products, Orders and Customers</p>
            <p>🛒 Order Manager — Order management</p>
            <p>📦 Product Manager — Product management</p>
          </div>
        </div>

      </div>
    </div>
  );
}