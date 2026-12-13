"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type OrderItem = {
  productId: string;
  variantId: string;
  name: string;
  price: number;
  image: string | null;
  size: string;
  color: string;
  quantity: number;
};

type CheckoutItem = OrderItem & {
  stock: number;
};

const districtsByDivision: Record<string, string[]> = {
  Dhaka: ["Dhaka", "Gazipur", "Kishoreganj", "Manikganj", "Munshiganj", "Narayanganj", "Narsingdi", "Tangail", "Faridpur", "Gopalganj", "Madaripur", "Rajbari", "Shariatpur"],
  Chattogram: ["Chattogram", "Cox's Bazar", "Cumilla", "Brahmanbaria", "Chandpur", "Feni", "Lakshmipur", "Noakhali", "Rangamati", "Bandarban", "Khagrachhari"],
  Rajshahi: ["Rajshahi", "Bogura", "Joypurhat", "Naogaon", "Natore", "Chapainawabganj", "Pabna", "Sirajganj"],
  Khulna: ["Khulna", "Bagerhat", "Chuadanga", "Jashore", "Jhenaidah", "Kushtia", "Magura", "Meherpur", "Narail", "Satkhira"],
  Barishal: ["Barishal", "Bhola", "Jhalokati", "Patuakhali", "Pirojpur", "Barguna"],
  Sylhet: ["Sylhet", "Moulvibazar", "Habiganj", "Sunamganj"],
  Rangpur: ["Rangpur", "Dinajpur", "Gaibandha", "Kurigram", "Lalmonirhat", "Nilphamari", "Panchagarh", "Thakurgaon"],
  Mymensingh: ["Mymensingh", "Jamalpur", "Netrokona", "Sherpur"]
};

export default function CheckoutPage() {
  const [items, setItems] = useState<CheckoutItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");
  const [transactionId, setTransactionId] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [finalTotal, setFinalTotal] = useState(0);
  const [finalDelivery, setFinalDelivery] = useState(0);

  const formatPrice = (price: number) =>
    `৳${Number(price).toLocaleString("en-BD")}`;

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  const deliveryCharge = division === "Dhaka" ? 70 : division ? 140 : 0;
  const grandTotal = subtotal + deliveryCharge;

  useEffect(() => {
    let active = true;

    async function loadCheckout() {
      const supabase = createClient();
      const params = new URLSearchParams(window.location.search);
      const productId = params.get("product");
      const variantId = params.get("variant");

      try {
        if (productId && variantId) {
          const [productResult, variantResult] = await Promise.all([
            supabase.from("products").select("id,name,price,image_url")
              .eq("id", productId).eq("is_active", true).single(),
            supabase.from("product_variants").select("id,product_id,size,color,stock")
              .eq("id", variantId).eq("product_id", productId).single()
          ]);

          if (productResult.error) throw new Error(productResult.error.message);
          if (variantResult.error) throw new Error(variantResult.error.message);
          if (variantResult.data.stock <= 0) throw new Error("This product is out of stock.");

          if (!active) return;

          setItems([{
            productId: productResult.data.id,
            variantId: variantResult.data.id,
            name: productResult.data.name,
            price: Number(productResult.data.price),
            image: productResult.data.image_url,
            size: variantResult.data.size,
            color: variantResult.data.color,
            quantity: 1,
            stock: variantResult.data.stock
          }]);
          return;
        }

        const saved = localStorage.getItem("fashion_order_list");
        if (!saved) throw new Error("Your Order List is empty.");

        const savedItems: OrderItem[] = JSON.parse(saved);
        if (!Array.isArray(savedItems) || savedItems.length === 0) {
          throw new Error("Your Order List is empty.");
        }

        const loadedItems: CheckoutItem[] = [];

        for (const item of savedItems) {
          const [productResult, variantResult] = await Promise.all([
            supabase.from("products").select("id,name,price,image_url")
              .eq("id", item.productId).eq("is_active", true).single(),
            supabase.from("product_variants").select("id,product_id,size,color,stock")
              .eq("id", item.variantId).eq("product_id", item.productId).single()
          ]);

          if (productResult.error || variantResult.error) {
            throw new Error(`Product "${item.name}" could not be loaded.`);
          }

          if (!Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1) {
            throw new Error(`Invalid quantity for ${item.name}.`);
          }

          loadedItems.push({
            productId: productResult.data.id,
            variantId: variantResult.data.id,
            name: productResult.data.name,
            price: Number(productResult.data.price),
            image: productResult.data.image_url,
            size: variantResult.data.size,
            color: variantResult.data.color,
            quantity: Number(item.quantity),
            stock: variantResult.data.stock
          });
        }

        if (active) setItems(loadedItems);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Unable to load checkout.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadCheckout();
    return () => { active = false; };
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!items.length) {
      setError("No products found.");
      return;
    }

    if (!customerName.trim() || !phone.trim() || !division || !district || !address.trim()) {
      setError("Please fill in all customer information.");
      return;
    }

    if (!/^[0-9+\-\s]{10,15}$/.test(phone.trim())) {
      setError("Please enter a valid mobile number.");
      return;
    }

    if (paymentMethod !== "cash_on_delivery" && !transactionId.trim()) {
      setError("Please enter your Transaction ID.");
      return;
    }

    if (paymentMethod !== "cash_on_delivery" && !/^[A-Za-z0-9-]{4,100}$/.test(transactionId.trim())) {
      setError("Please enter a valid Transaction ID.");
      return;
    }

    for (const item of items) {
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100 || item.quantity > item.stock) {
        setError(`${item.name}: Available stock is ${item.stock}.`);
        return;
      }
    }

    setSubmitting(true);

    try {
      const supabase = createClient();
      const orderItems = items.map(item => ({
        product_id: item.productId,
        variant_id: item.variantId,
        quantity: item.quantity
      }));

      const { data, error: orderError } = await supabase.rpc(
        "place_multi_item_order",
        {
          p_customer_name: customerName.trim(),
          p_phone: phone.trim(),
          p_division: division,
          p_district: district,
          p_address: address.trim(),
          p_items: orderItems,
          p_payment_method: paymentMethod,
          p_transaction_id: paymentMethod === "cash_on_delivery" ? null : transactionId.trim()
        }
      );

      if (orderError) throw new Error(orderError.message);

      const result = Array.isArray(data) ? data[0] : data;
      if (!result?.order_number) {
        throw new Error("Order number was not returned. Please contact the store before trying again.");
      }

      setOrderNumber(result.order_number);
      setFinalTotal(grandTotal);
      setFinalDelivery(deliveryCharge);

      const params = new URLSearchParams(window.location.search);
      if (!params.get("product") && !params.get("variant")) {
        localStorage.removeItem("fashion_order_list");
        window.dispatchEvent(new Event("orderListUpdated"));
      }

      setSuccess(true);
    } catch (err) {
      console.error("CHECKOUT ERROR:", err);
      setError(err instanceof Error ? err.message : "Unable to place order.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <main className="min-h-screen flex items-center justify-center bg-[#f8f3eb]">Loading checkout...</main>;
  }

  if (success) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f8f3eb] px-5 text-[#49382c]">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow">
          <div className="text-6xl">✅</div>
          <h1 className="mt-5 text-2xl font-bold">Order Successful!</h1>
          <p className="mt-3 text-[#796858]">Your order has been received successfully.</p>
          <div className="mt-5 rounded-lg bg-[#f8f3eb] p-4">
            <p className="text-sm text-[#796858]">Your Order Number</p>
            <p className="mt-1 text-xl font-bold">{orderNumber}</p>
          </div>
          <div className="mt-4 space-y-2 text-left">
            <div className="flex justify-between"><span>Delivery Charge</span><b>{formatPrice(finalDelivery)}</b></div>
            <div className="flex justify-between"><span>Grand Total</span><b>{formatPrice(finalTotal)}</b></div>
          </div>
          <p className="mt-4 font-semibold">Order Status: Pending</p>
          <a href="/" className="mt-7 block rounded-md bg-[#49382c] py-3 font-semibold text-white">Continue Shopping</a>
        </div>
      </main>
    );
  }

  if (error && items.length === 0) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f8f3eb] px-5">
        <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow">
          <p className="text-red-600">{error}</p>
          <a href="/order-list" className="mt-5 inline-block font-semibold underline">Back to Order List</a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f3eb] px-4 py-10 text-[#49382c]">
      <div className="mx-auto max-w-5xl">
        <a href="/order-list" className="font-semibold text-[#a77b55]">← Back to Order List</a>
        <h1 className="mb-8 mt-5 text-3xl font-bold">Checkout</h1>

        <div className="grid gap-8 md:grid-cols-2">
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-xl font-bold">Order Summary</h2>

            <div className="space-y-5">
              {items.map((item, index) => (
                <div key={`${item.variantId}-${index}`} className="flex gap-4 border-b border-[#eadbc9] pb-5">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eadbc9]">
                    {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : <span className="text-3xl">👕</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold">{item.name}</h3>
                    <p className="mt-1 text-sm text-[#796858]">Size: {item.size} | Color: {item.color}</p>
                    <p className="mt-1 text-sm text-[#796858]">Quantity: {item.quantity}</p>
                    <p className="mt-2 font-semibold">{formatPrice(item.price * item.quantity)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 border-t border-[#eadbc9] pt-5 space-y-3">
              <div className="flex justify-between"><span>Total Products</span><span>{items.length}</span></div>
              <div className="flex justify-between"><span>Total Quantity</span><span>{items.reduce((sum, item) => sum + item.quantity, 0)}</span></div>
              <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
              <div className="flex justify-between"><span>Delivery Charge</span><span>{formatPrice(deliveryCharge)}</span></div>
              <div className="flex justify-between border-t pt-3 text-xl font-bold"><span>Grand Total</span><span>{formatPrice(grandTotal)}</span></div>
              <p className="text-xs text-[#796858]">Delivery charge is based on your selected division.</p>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="mb-5 text-xl font-bold">Customer Information</h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold">Customer Name</label>
                <input required value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Enter your full name" className="w-full rounded-md border border-[#d8c7b5] p-3" />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Mobile Number</label>
                <input type="tel" required value={phone} onChange={e => setPhone(e.target.value)} placeholder="01XXXXXXXXX" className="w-full rounded-md border border-[#d8c7b5] p-3" />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Division</label>
                <select required value={division} onChange={e => { setDivision(e.target.value); setDistrict(""); }} className="w-full rounded-md border border-[#d8c7b5] bg-white p-3">
                  <option value="">Select Division</option>
                  {Object.keys(districtsByDivision).map(name => <option key={name} value={name}>{name}</option>)}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">District</label>
                <select required value={district} onChange={e => setDistrict(e.target.value)} disabled={!division} className="w-full rounded-md border border-[#d8c7b5] bg-white p-3 disabled:bg-gray-100">
                  <option value="">Select District</option>
                  {division && districtsByDivision[division].map(name => <option key={name} value={name}>{name}</option>)}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Detailed Delivery Address</label>
                <textarea required rows={4} value={address} onChange={e => setAddress(e.target.value)} placeholder="House number, road, area, thana, etc." className="w-full rounded-md border border-[#d8c7b5] p-3" />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Payment Method</label>
                <select value={paymentMethod} onChange={e => { setPaymentMethod(e.target.value); setTransactionId(""); }} className="w-full rounded-md border border-[#d8c7b5] bg-white p-3">
                  <option value="cash_on_delivery">Cash on Delivery</option>
                  <option value="bkash">bKash Personal</option>
                  <option value="nagad">Nagad Personal</option>
                </select>
              </div>

              {paymentMethod !== "cash_on_delivery" && (
                <div className="rounded-lg border border-[#eadbc9] bg-[#faf6f0] p-4 space-y-3">
                  <p className="font-semibold">{paymentMethod === "bkash" ? "bKash Personal Payment" : "Nagad Personal Payment"}</p>
                  <p className="text-sm">Send Money to this number:</p>
                  <div className="flex items-center justify-between gap-2 rounded-md bg-white p-3">
                    <strong className="text-lg tracking-wide">01701921201</strong>
                    <button type="button" onClick={() => navigator.clipboard.writeText("01701921201")} className="rounded bg-[#ead8c5] px-3 py-2 text-sm font-semibold">Copy</button>
                  </div>
                  <p className="text-xs text-[#796858]">After completing the payment, enter your Transaction ID below. Your payment will be verified by the admin.</p>
                  <div>
                    <label className="mb-2 block text-sm font-semibold">Transaction ID</label>
                    <input required value={transactionId} onChange={e => setTransactionId(e.target.value)} placeholder="Enter Transaction ID" className="w-full rounded-md border border-[#d8c7b5] p-3" />
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                  <strong>Order Failed:</strong>
                  <p className="mt-1 break-words">{error}</p>
                </div>
              )}

              <button type="submit" disabled={submitting || items.length === 0} className="w-full rounded-md bg-[#49382c] py-4 font-semibold text-white hover:bg-[#75553e] disabled:cursor-not-allowed disabled:bg-gray-400">
                {submitting ? "Placing Order..." : "Place Order"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}