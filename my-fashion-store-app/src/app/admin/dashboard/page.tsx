"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

type Order = {
  id: string;
  order_number: string;
  full_name: string;
  total_amount: number;
  status: string;
  created_at: string | null;
};

export default function DashboardPage() {
  const supabase = createClient();
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      const { data: authData } = await supabase.auth.getUser();

      if (!authData.user) {
        router.replace("/login");
        return;
      }

      if (
        authData.user.email?.toLowerCase() !==
        "mmssroysurjo420@gmail.com"
      ) {
        setMessage("Access denied. Admin only.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, order_number, full_name, total_amount, status, created_at"
        )
        .order("created_at", { ascending: false });

      if (error) {
        setMessage(error.message);
      } else {
        setOrders((data || []) as Order[]);
      }

      setLoading(false);
    }

    loadDashboard();
  }, []);

  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (o) => o.status === "Pending"
  ).length;

  const deliveredOrders = orders.filter(
    (o) => o.status === "Delivered"
  ).length;

  const cancelledOrders = orders.filter(
    (o) => o.status === "Cancelled"
  ).length;

  const activeOrders = orders.filter(
    (o) => o.status !== "Cancelled"
  );

  const totalSales = activeOrders.reduce(
    (sum, order) => sum + Number(order.total_amount || 0),
    0
  );

  const deliveredSales = orders
    .filter((o) => o.status === "Delivered")
    .reduce(
      (sum, order) => sum + Number(order.total_amount || 0),
      0
    );

  function formatDate(date: string | null) {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  const stats = [
    {
      title: "Total Orders",
      value: totalOrders,
      color: "text-[#3b2415]",
    },
    {
      title: "Total Order Value",
      value: `৳${totalSales.toFixed(2)}`,
      color: "text-blue-800",
    },
    {
      title: "Pending Orders",
      value: pendingOrders,
      color: "text-orange-700",
    },
    {
      title: "Delivered Orders",
      value: deliveredOrders,
      color: "text-green-800",
    },
    {
      title: "Cancelled Orders",
      value: cancelledOrders,
      color: "text-red-800",
    },
    {
      title: "Delivered Sales",
      value: `৳${deliveredSales.toFixed(2)}`,
      color: "text-green-800",
    },
  ];

  return (
    <main className="min-h-screen bg-[#f8f1e8] p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#3b2415]">
              Admin Dashboard
            </h1>

            <p className="mt-2 font-medium text-[#654321]">
              My Fashion Store - Business Overview
            </p>
          </div>

          <button
            onClick={() => router.push("/admin/orders")}
            className="rounded-lg bg-[#8b5e3c] px-5 py-3 font-semibold text-white hover:bg-[#654321]"
          >
            View All Orders
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-lg bg-white p-4 font-semibold text-red-700">
            {message}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center font-semibold text-[#3b2415]">
            Loading Dashboard...
          </div>
        ) : (
          <>
            <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {stats.map((stat) => (
                <div
                  key={stat.title}
                  className="rounded-xl border border-[#e5d5c4] bg-white p-6 shadow-sm"
                >
                  <p className="font-semibold text-[#654321]">
                    {stat.title}
                  </p>

                  <h2 className={`mt-3 text-3xl font-bold ${stat.color}`}>
                    {stat.value}
                  </h2>
                </div>
              ))}
            </div>

            <section className="rounded-xl border border-[#e5d5c4] bg-white p-5 shadow-sm">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-[#3b2415]">
                  Recent Orders
                </h2>

                <span className="text-sm font-semibold text-[#654321]">
                  Latest 10 orders
                </span>
              </div>

              {orders.length === 0 ? (
                <p className="py-8 text-center font-medium text-[#654321]">
                  No orders found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left">
                    <thead>
                      <tr className="border-b-2 border-[#d8c2aa] bg-[#f3e6d8] text-sm font-bold text-[#3b2415]">
                        <th className="p-3">Order Number</th>
                        <th className="p-3">Customer</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Date</th>
                      </tr>
                    </thead>

                    <tbody className="text-[#3b2415]">
                      {orders.slice(0, 10).map((order) => (
                        <tr
                          key={order.id}
                          className="border-b border-[#eadfd3] hover:bg-[#faf5ef]"
                        >
                          <td className="p-3 font-bold text-[#3b2415]">
                            {order.order_number}
                          </td>

                          <td className="p-3 font-semibold text-[#3b2415]">
                            {order.full_name}
                          </td>

                          <td className="p-3 font-semibold text-[#3b2415]">
                            ৳{Number(order.total_amount).toFixed(2)}
                          </td>

                          <td className="p-3">
                            <span className="inline-block rounded-full border border-[#d8b9a0] bg-[#f3e6d8] px-3 py-1 text-xs font-bold text-[#3b2415]">
                              {order.status}
                            </span>
                          </td>

                          <td className="p-3 text-sm font-medium text-[#654321]">
                            {formatDate(order.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

      </div>
    </main>
  );
}