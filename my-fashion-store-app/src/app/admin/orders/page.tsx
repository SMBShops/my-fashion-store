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
  transaction_id: string | null;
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

type OrderItem = {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  size: string | null;
  color: string | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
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
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [updatingPaymentId, setUpdatingPaymentId] = useState("");
  const [message, setMessage] = useState("");
  const [expandedOrders, setExpandedOrders] = useState<string[]>([]);

  async function loadOrders() {
    setLoading(true);
    setMessage("");

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      router.replace("/login");
      return;
    }

    const { data: roleData, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (
      roleError ||
      !roleData ||
      !["super_admin", "manager", "order_manager"].includes(roleData.role)
    ) {
      setMessage("Access denied. You do not have permission to manage orders.");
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

    const orderIds = orderList.map((order) => order.id);
    let items: OrderItem[] = [];

    if (orderIds.length > 0) {
      const { data, error } = await supabase
        .from("order_items")
        .select("*")
        .in("order_id", orderIds);

      if (error) {
        setMessage("Order items loading error: " + error.message);
      } else {
        items = (data || []) as OrderItem[];
      }
    }

    setOrderItems(items);

    const productIds = [
      ...new Set([
        ...orderList.map((o) => o.product_id).filter((id): id is string => Boolean(id)),
        ...items.map((i) => i.product_id).filter((id): id is string => Boolean(id)),
      ]),
    ];

    const variantIds = [
      ...new Set([
        ...orderList.map((o) => o.variant_id).filter((id): id is string => Boolean(id)),
        ...items.map((i) => i.variant_id).filter((id): id is string => Boolean(id)),
      ]),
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

  function toggleDetails(orderId: string) {
    setExpandedOrders((old) =>
      old.includes(orderId)
        ? old.filter((id) => id !== orderId)
        : [...old, orderId]
    );
  }

  // Update Order Status + Activity Logging
  async function updateStatus(orderId: string, newStatus: string) {
    const oldOrder = orders.find((order) => order.id === orderId);

    if (!oldOrder || oldOrder.status === newStatus) return;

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

    setOrders((old) =>
      old.map((order) =>
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );

    const { error: logError } = await supabase.rpc("log_admin_activity", {
      p_action: "ORDER_STATUS_UPDATED",
      p_table_name: "orders",
      p_record_id: orderId,
      p_details: {
        order_number: oldOrder.order_number,
        customer_name: oldOrder.full_name,
        old_status: oldOrder.status,
        new_status: newStatus,
      },
    });

    if (logError) {
      console.error("Order activity log error:", logError);
      setMessage(
        "Order updated, but Activity Log could not be saved: " +
          logError.message
      );
    } else {
      setMessage("Order status updated and Activity Log saved!");
    }

    setUpdatingId("");
  }

  // Verify Payment + Activity Logging
  async function verifyPayment(orderId: string) {
    const confirmed = window.confirm(
      "Have you verified the payment in your bKash/Nagad account? Check that the Transaction ID and amount match before continuing."
    );

    if (!confirmed) return;

    const oldOrder = orders.find((order) => order.id === orderId);

    if (!oldOrder) return;

    if (!oldOrder.transaction_id) {
      setMessage("Transaction ID is missing. Payment cannot be verified.");
      return;
    }

    setUpdatingPaymentId(orderId);
    setMessage("");

    const { error } = await supabase
      .from("orders")
      .update({ payment_status: "paid" })
      .eq("id", orderId);

    if (error) {
      setMessage("Payment update failed: " + error.message);
      setUpdatingPaymentId("");
      return;
    }

    setOrders((old) =>
      old.map((order) =>
        order.id === orderId
          ? { ...order, payment_status: "paid" }
          : order
      )
    );

    const { error: logError } = await supabase.rpc("log_admin_activity", {
      p_action: "PAYMENT_MARKED_PAID",
      p_table_name: "orders",
      p_record_id: orderId,
      p_details: {
        order_number: oldOrder.order_number,
        customer_name: oldOrder.full_name,
        payment_method: oldOrder.payment_method,
        transaction_id: oldOrder.transaction_id,
        old_payment_status: oldOrder.payment_status,
        new_payment_status: "paid",
      },
    });

    if (logError) {
      console.error("Payment activity log error:", logError);
      setMessage(
        "Payment updated, but Activity Log could not be saved: " +
          logError.message
      );
    } else {
      setMessage("Payment marked as Paid and Activity Log saved!");
    }

    setUpdatingPaymentId("");
  }

  const filteredOrders = orders.filter((order) => {
    const keyword = search.toLowerCase();

    return (
      order.order_number.toLowerCase().includes(keyword) ||
      order.full_name.toLowerCase().includes(keyword) ||
      order.phone.toLowerCase().includes(keyword) ||
      (order.transaction_id || "").toLowerCase().includes(keyword)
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

  function paymentMethodLabel(method: string) {
    const labels: Record<string, string> = {
      cash_on_delivery: "Cash on Delivery",
      bkash: "bKash Personal",
      nagad: "Nagad Personal",
    };

    return labels[method] || method;
  }

  function paymentStatusLabel(status: string) {
    return status?.toLowerCase() === "paid" ? "Paid" : "Unpaid";
  }

  return (
    <main className="min-h-screen bg-[#f5eee5] p-3 text-[#2b2118] md:p-6">
      <div className="mx-auto max-w-7xl">

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-[#4b2e18]">
              Order Management
            </h1>
            <p className="mt-1 text-sm font-medium text-[#655344]">
              Manage orders and verify customer payments
            </p>
          </div>

          <button
            onClick={loadOrders}
            disabled={loading}
            className="rounded-lg bg-[#704522] px-4 py-2 text-sm font-bold text-white hover:bg-[#543219] disabled:opacity-50"
          >
            {loading ? "Loading..." : "Refresh Orders"}
          </button>
        </div>

        <div className="mb-4 grid grid-cols-3 gap-2">
          <div className="rounded-lg border border-[#e2d1bd] bg-white p-3 shadow-sm">
            <p className="text-xs font-semibold text-[#655344]">Total Orders</p>
            <h2 className="mt-1 text-2xl font-bold text-[#4b2e18]">
              {orders.length}
            </h2>
          </div>

          <div className="rounded-lg border border-[#e2d1bd] bg-white p-3 shadow-sm">
            <p className="text-xs font-semibold text-[#655344]">Pending</p>
            <h2 className="mt-1 text-2xl font-bold text-orange-700">
              {orders.filter((o) => o.status?.toLowerCase() === "pending").length}
            </h2>
          </div>

          <div className="rounded-lg border border-[#e2d1bd] bg-white p-3 shadow-sm">
            <p className="text-xs font-semibold text-[#655344]">Paid Orders</p>
            <h2 className="mt-1 text-2xl font-bold text-green-700">
              {orders.filter((o) => o.payment_status?.toLowerCase() === "paid").length}
            </h2>
          </div>
        </div>

        <div className="mb-4 rounded-lg border border-[#e2d1bd] bg-white p-3 shadow-sm">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Order, Customer, Phone or Transaction ID..."
            className="w-full rounded-lg border border-[#cdb99f] p-3 text-sm font-medium text-[#2b2118] outline-none placeholder:text-[#786b5e] focus:border-[#704522]"
          />
        </div>

        {message && (
          <p className="mb-4 rounded-lg border border-[#e2d1bd] bg-white p-3 text-sm font-semibold text-[#4b2e18]">
            {message}
          </p>
        )}

        {loading ? (
          <div className="rounded-lg bg-white p-8 text-center font-semibold">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="rounded-lg bg-white p-8 text-center font-semibold">
            No orders found.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const items = orderItems.filter((item) => item.order_id === order.id);
              const isPaid = order.payment_status?.toLowerCase() === "paid";
              const isOnlinePayment =
                order.payment_method === "bkash" ||
                order.payment_method === "nagad";
              const isExpanded = expandedOrders.includes(order.id);

              const product = getProduct(order.product_id);
              const variant = getVariant(order.variant_id);

              return (
                <div
                  key={order.id}
                  className="overflow-hidden rounded-lg border border-[#ddcbb6] bg-white shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 md:p-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-extrabold text-[#4b2e18]">
                          {order.order_number}
                        </h2>
                        <span className="rounded-full bg-[#fce7f3] px-2.5 py-1 text-xs font-bold text-[#831843]">
                          {order.status}
                        </span>
                      </div>

                      <p className="mt-1 text-sm font-bold text-[#2b2118]">
                        {order.full_name}
                      </p>

                      <p className="text-xs font-medium text-[#655344]">
                        {order.phone} · {formatDate(order.created_at)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-semibold text-[#655344]">
                        Total Amount
                      </p>
                      <p className="text-lg font-extrabold text-[#704522]">
                        ৳{Number(order.total_amount).toFixed(2)}
                      </p>
                      <p className={`text-xs font-bold ${isPaid ? "text-green-700" : "text-red-700"}`}>
                        {paymentStatusLabel(order.payment_status)}
                      </p>
                    </div>

                    <button
                      onClick={() => toggleDetails(order.id)}
                      className="w-full rounded-lg border border-[#cdb99f] bg-[#f8f1e8] px-3 py-2 text-sm font-bold text-[#704522] hover:bg-[#efe2d2] sm:w-auto"
                    >
                      {isExpanded ? "Hide Details ▲" : "View Details ▼"}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-[#e2d1bd] bg-[#fffdf9] p-3 md:p-4">

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="rounded-lg border border-[#e2d1bd] bg-white p-3">
                          <h3 className="mb-2 font-bold text-[#4b2e18]">
                            Customer Information
                          </h3>
                          <p className="mb-1 text-sm"><strong>Name:</strong> {order.full_name}</p>
                          <p className="mb-1 text-sm"><strong>Phone:</strong> {order.phone}</p>
                          <p className="mb-1 text-sm"><strong>City/District:</strong> {order.city}</p>
                          <p className="break-words text-sm">
                            <strong>Address:</strong> {order.delivery_address}
                          </p>
                        </div>

                        <div className="rounded-lg border border-[#e2d1bd] bg-white p-3">
                          <h3 className="mb-2 font-bold text-[#4b2e18]">
                            Product Information
                          </h3>

                          {items.length > 0 ? (
                            <div className="space-y-3">
                              {items.map((item) => {
                                const itemProduct = getProduct(item.product_id);

                                return (
                                  <div key={item.id} className="flex gap-3 border-b border-[#eee1d2] pb-3 last:border-0">
                                    {itemProduct?.image_url && (
                                      <img
                                        src={itemProduct.image_url}
                                        alt={item.product_name}
                                        className="h-16 w-16 rounded-md border object-cover"
                                      />
                                    )}
                                    <div className="text-sm">
                                      <p className="font-bold text-[#4b2e18]">{item.product_name}</p>
                                      <p>Size: {item.size || "N/A"} · Color: {item.color || "N/A"}</p>
                                      <p>Quantity: {item.quantity}</p>
                                      <p>Unit Price: ৳{Number(item.unit_price).toFixed(2)}</p>
                                      <p className="font-bold text-[#704522]">
                                        Item Total: ৳{Number(item.subtotal).toFixed(2)}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <>
                              {product?.image_url && (
                                <img
                                  src={product.image_url}
                                  alt={product.name}
                                  className="mb-2 h-16 w-16 rounded-md border object-cover"
                                />
                              )}
                              <p className="text-sm"><strong>Product:</strong> {product?.name || "Product not found"}</p>
                              <p className="text-sm"><strong>Size:</strong> {variant?.size || "N/A"}</p>
                              <p className="text-sm"><strong>Color:</strong> {variant?.color || "N/A"}</p>
                              <p className="text-sm"><strong>Quantity:</strong> {order.quantity}</p>
                              <p className="text-sm"><strong>Unit Price:</strong> ৳{Number(order.unit_price).toFixed(2)}</p>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 rounded-lg border border-[#e2d1bd] bg-[#f8f1e8] p-3">
                        <div className="flex justify-between gap-3 text-sm font-semibold">
                          <span>Subtotal</span>
                          <strong>৳{Number(order.subtotal).toFixed(2)}</strong>
                        </div>
                        <div className="mt-2 flex justify-between gap-3 text-sm font-semibold">
                          <span>Delivery Charge</span>
                          <strong>৳{Number(order.delivery_charge).toFixed(2)}</strong>
                        </div>
                        <div className="mt-3 flex justify-between gap-3 border-t border-[#d6c1a8] pt-3">
                          <strong>Total Amount</strong>
                          <strong className="text-lg font-extrabold text-[#704522]">
                            ৳{Number(order.total_amount).toFixed(2)}
                          </strong>
                        </div>
                      </div>

                      <div className="mt-4 rounded-lg border border-[#d8c3aa] bg-white p-3">
                        <h3 className="mb-2 font-bold text-[#4b2e18]">
                          Payment Information
                        </h3>

                        <p className="text-sm font-semibold">
                          <strong>Payment Method:</strong> {paymentMethodLabel(order.payment_method)}
                        </p>

                        {isOnlinePayment && (
                          <div className="mt-2 rounded-lg border border-blue-200 bg-blue-50 p-3">
                            <p className="text-sm font-bold text-blue-950">Transaction ID</p>
                            <p className="mt-1 break-all font-mono text-sm font-bold text-blue-900">
                              {order.transaction_id || "Not provided"}
                            </p>
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <p className="text-sm font-semibold">
                            <strong>Payment Status:</strong>{" "}
                            <span className={isPaid ? "font-extrabold text-green-700" : "font-extrabold text-red-700"}>
                              {paymentStatusLabel(order.payment_status)}
                            </span>
                          </p>

                          {isOnlinePayment && !isPaid && (
                            <button
                              onClick={() => verifyPayment(order.id)}
                              disabled={updatingPaymentId === order.id || !order.transaction_id}
                              className="rounded-lg bg-green-700 px-4 py-2 text-sm font-bold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {updatingPaymentId === order.id ? "Updating..." : "Mark as Paid"}
                            </button>
                          )}

                          {isPaid && (
                            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
                              Payment Verified
                            </span>
                          )}
                        </div>

                        {isOnlinePayment && !order.transaction_id && (
                          <p className="mt-2 text-sm font-semibold text-red-700">
                            Transaction ID is missing. Payment cannot be marked as Paid.
                          </p>
                        )}

                        {order.payment_method === "cash_on_delivery" && (
                          <p className="mt-2 text-sm text-[#514234]">
                            Cash on Delivery: collect payment from the customer upon delivery.
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <label className="text-sm font-bold text-[#4b2e18]">
                          Update Order Status:
                        </label>

                        <select
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) => updateStatus(order.id, e.target.value)}
                          className="min-w-40 rounded-lg border border-[#cdb99f] bg-white px-3 py-2 text-sm font-semibold text-[#2b2118] outline-none focus:border-[#704522] disabled:opacity-50"
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>

                        {updatingId === order.id && (
                          <span className="text-sm font-semibold text-[#655344]">
                            Updating...
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}