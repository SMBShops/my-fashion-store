"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";

type Order = {
  id: string;
  order_number: string;
  full_name: string;
  phone: string;
  delivery_address: string;
  city: string;
  subtotal: number;
  delivery_charge: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  status: string;
  created_at: string | null;
  product_id: string | null;
  variant_id: string | null;
  quantity: number;
  unit_price: number;
};

type Product = {
  id: string;
  name: string;
  image_url: string | null;
};

type Variant = {
  id: string;
  size: string;
  color: string;
};

const STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

export default function OrdersPage() {
  const supabase = createClient();
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [message, setMessage] = useState("");

  async function loadOrders() {
    setLoading(true);
    setMessage("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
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

    const { data: orderData, error: orderError } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (orderError) {
      setMessage("Orders loading error: " + orderError.message);
      setLoading(false);
      return;
    }

    const orderList = (orderData || []) as Order[];
    setOrders(orderList);

    const productIds = [
      ...new Set(
        orderList
          .map((order) => order.product_id)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    const variantIds = [
      ...new Set(
        orderList
          .map((order) => order.variant_id)
          .filter((id): id is string => Boolean(id))
      ),
    ];

    if (productIds.length > 0) {
      const { data, error } = await supabase
        .from("products")
        .select("id, name, image_url")
        .in("id", productIds);

      if (error) {
        setMessage("Product loading error: " + error.message);
      } else {
        setProducts(data || []);
      }
    } else {
      setProducts([]);
    }

    if (variantIds.length > 0) {
      const { data, error } = await supabase
        .from("product_variants")
        .select("id, size, color")
        .in("id", variantIds);

      if (error) {
        setMessage("Variant loading error: " + error.message);
      } else {
        setVariants(data || []);
      }
    } else {
      setVariants([]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function updateStatus(orderId: string, newStatus: string) {
    setUpdatingId(orderId);
    setMessage("");

    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (error) {
      setMessage("Status update failed: " + error.message);
      setUpdatingId("");
      return;
    }

    setOrders((oldOrders) =>
      oldOrders.map((order) =>
        order.id === orderId
          ? { ...order, status: newStatus }
          : order
      )
    );

    setMessage("Order status updated successfully!");
    setUpdatingId("");
  }

  const filteredOrders = orders.filter((order) => {
    const keyword = search.toLowerCase();

    return (
      order.order_number.toLowerCase().includes(keyword) ||
      order.full_name.toLowerCase().includes(keyword) ||
      order.phone.toLowerCase().includes(keyword)
    );
  });

  function getProduct(id: string | null) {
    return products.find((item) => item.id === id);
  }

  function getVariant(id: string | null) {
    return variants.find((item) => item.id === id);
  }

  function formatDate(date: string | null) {
    if (!date) return "N/A";

    return new Date(date).toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <main className="min-h-screen bg-[#f8f1e8] p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-[#654321]">
              Order Management
            </h1>
            <p className="mt-1 text-gray-600">
              Manage all customer orders
            </p>
          </div>

          <button
            onClick={loadOrders}
            disabled={loading}
            className="rounded-lg bg-[#8b5e3c] px-5 py-3 text-white disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Orders"}
          </button>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-gray-500">Total Orders</p>
            <h2 className="mt-2 text-3xl font-bold text-[#654321]">
              {orders.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-gray-500">Pending Orders</p>
            <h2 className="mt-2 text-3xl font-bold text-orange-600">
              {orders.filter((o) => o.status === "Pending").length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <p className="text-gray-500">Delivered Orders</p>
            <h2 className="mt-2 text-3xl font-bold text-green-600">
              {orders.filter((o) => o.status === "Delivered").length}
            </h2>
          </div>
        </div>

        <div className="mb-5 rounded-xl bg-white p-4 shadow">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order Number, Customer Name or Phone..."
            className="w-full rounded-lg border p-3 outline-none focus:border-[#8b5e3c]"
          />
        </div>

        {message && (
          <p className="mb-5 rounded-lg bg-white p-4 text-[#654321]">
            {message}
          </p>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center text-gray-500">
            No orders found.
          </div>
        ) : (
          <div className="space-y-5">
            {filteredOrders.map((order) => {
              const product = getProduct(order.product_id);
              const variant = getVariant(order.variant_id);

              return (
                <div
                  key={order.id}
                  className="rounded-xl bg-white p-5 shadow"
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                    <div>
                      <h2 className="text-lg font-bold text-[#654321]">
                        {order.order_number}
                      </h2>
                      <p className="text-sm text-gray-500">
                        {formatDate(order.created_at)}
                      </p>
                    </div>

                    <span className="rounded-full bg-pink-100 px-4 py-2 text-sm font-semibold text-pink-800">
                      {order.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

                    <div>
                      <h3 className="mb-2 font-bold text-[#654321]">
                        Customer Information
                      </h3>

                      <p>
                        <strong>Name:</strong> {order.full_name}
                      </p>
                      <p>
                        <strong>Phone:</strong> {order.phone}
                      </p>
                      <p>
                        <strong>City/District:</strong> {order.city}
                      </p>
                      <p className="mt-2 text-sm text-gray-600">
                        <strong>Address:</strong>{" "}
                        {order.delivery_address}
                      </p>
                    </div>

                    <div>
                      <h3 className="mb-2 font-bold text-[#654321]">
                        Product Information
                      </h3>

                      {product?.image_url && (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="mb-3 h-20 w-20 rounded-lg border object-cover"
                        />
                      )}

                      <p>
                        <strong>Product:</strong>{" "}
                        {product?.name || "Product not found"}
                      </p>
                      <p>
                        <strong>Size:</strong>{" "}
                        {variant?.size || "N/A"}
                      </p>
                      <p>
                        <strong>Color:</strong>{" "}
                        {variant?.color || "N/A"}
                      </p>
                      <p>
                        <strong>Quantity:</strong> {order.quantity}
                      </p>
                      <p>
                        <strong>Unit Price:</strong> ৳
                        {Number(order.unit_price).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 rounded-lg bg-[#f8f1e8] p-4">
                    <div className="flex justify-between gap-3">
                      <span>Subtotal</span>
                      <strong>৳{Number(order.subtotal).toFixed(2)}</strong>
                    </div>

                    <div className="mt-2 flex justify-between gap-3">
                      <span>Delivery Charge</span>
                      <strong>
                        ৳{Number(order.delivery_charge).toFixed(2)}
                      </strong>
                    </div>

                    <div className="mt-3 flex justify-between gap-3 border-t border-[#e8d8c5] pt-3 text-lg">
                      <strong>Total Amount</strong>
                      <strong className="text-[#8b5e3c]">
                        ৳{Number(order.total_amount).toFixed(2)}
                      </strong>
                    </div>

                    <div className="mt-3 text-sm text-gray-600">
                      <p>
                        Payment Method: {order.payment_method}
                      </p>
                      <p>
                        Payment Status: {order.payment_status}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <label className="font-semibold text-[#654321]">
                      Update Order Status:
                    </label>

                    <select
                      value={order.status}
                      disabled={updatingId === order.id}
                      onChange={(e) =>
                        updateStatus(order.id, e.target.value)
                      }
                      className="min-w-48 rounded-lg border p-3 disabled:opacity-50"
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>

                    {updatingId === order.id && (
                      <span className="text-sm text-gray-500">
                        Updating...
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </main>
  );
}