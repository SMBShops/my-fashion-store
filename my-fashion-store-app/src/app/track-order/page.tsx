"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type OrderTracking = {
  order_number: string;
  status: string;
  created_at: string;
  total_amount: number;
};

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<OrderTracking | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleTrack(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setOrder(null);

    if (!orderNumber.trim() || !phone.trim()) {
      setError("Please enter your Order Number and Phone Number.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();

      const { data, error: rpcError } = await supabase.rpc(
        "track_customer_order",
        {
          p_order_number: orderNumber.trim(),
          p_phone: phone.trim(),
        }
      );

      if (rpcError) throw rpcError;

      const result = Array.isArray(data) ? data[0] : data;

      if (!result) {
        setError("Order not found. Please check your Order Number and Phone Number.");
        return;
      }

      setOrder(result as OrderTracking);
    } catch (err) {
      console.error("TRACK ORDER ERROR:", err);
      setError("Unable to track your order. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const status = order?.status?.toLowerCase() || "";

  const statusLabels: Record<string, string> = {
    pending: "Pending",
    confirmed: "Confirmed",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };

  return (
    <main className="min-h-screen bg-[#f8f3eb] px-4 py-12 text-[#49382c]">
      <div className="mx-auto max-w-lg">
        <a href="/" className="font-semibold text-[#a77b55]">
          ← Back to Home
        </a>

        <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <div className="text-center">
            <div className="text-5xl">📦</div>
            <h1 className="mt-4 text-2xl font-bold">
              Track Your Order
            </h1>
            <p className="mt-2 text-sm text-[#796858]">
              Enter your Order Number and Mobile Number to check your order status.
            </p>
          </div>

          <form onSubmit={handleTrack} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Order Number
              </label>
              <input
                required
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="Enter your Order Number"
                className="w-full rounded-md border border-[#d8c7b5] p-3 outline-none focus:border-[#a77b55]"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Mobile Number
              </label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full rounded-md border border-[#d8c7b5] p-3 outline-none focus:border-[#a77b55]"
              />
            </div>

            {error && (
              <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[#49382c] py-3 font-semibold text-white hover:bg-[#75553e] disabled:bg-gray-400"
            >
              {loading ? "Checking..." : "Track Order"}
            </button>
          </form>

          {order && (
            <div className="mt-8 rounded-xl border border-[#eadbc9] bg-[#faf6f0] p-5">
              <h2 className="text-lg font-bold">Order Found!</h2>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <span>Order Number</span>
                  <strong>{order.order_number}</strong>
                </div>

                <div className="flex justify-between gap-3">
                  <span>Order Date</span>
                  <strong>
                    {new Date(order.created_at).toLocaleDateString("en-BD")}
                  </strong>
                </div>

                <div className="flex justify-between gap-3">
                  <span>Total Amount</span>
                  <strong>
                    ৳{Number(order.total_amount).toLocaleString("en-BD")}
                  </strong>
                </div>

                <div className="flex justify-between gap-3 border-t border-[#eadbc9] pt-3">
                  <span>Order Status</span>
                  <strong className="text-[#8b603d]">
                    {statusLabels[status] || order.status}
                  </strong>
                </div>
              </div>

              <p className="mt-4 text-xs text-[#796858]">
                Your order status is updated by the store administrator.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}