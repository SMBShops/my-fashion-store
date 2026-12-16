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

type VariantOption = {
  id: string;
  product_id: string;
  size: string;
  color: string;
  stock: number;
};

type CheckoutItem = OrderItem & {
  stock: number;
  originalPrice: number;
  discountPercent: number;
  variants: VariantOption[];
};

type DbProduct = {
  id: string;
  name: string;
  price: number;
  discount_percent: number | null;
  image_url: string | null;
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

function makeCheckoutItem(
  product: DbProduct,
  rawVariants: VariantOption[],
  preferredVariantId: string,
  quantity: number
): CheckoutItem {
  const variants = Array.isArray(rawVariants)
    ? rawVariants
    : [];

  const availableVariants = variants.filter(
    variant => Number(variant.stock) > 0
  );

  if (availableVariants.length === 0) {
    throw new Error(`${product.name} is out of stock.`);
  }

  const selectedVariant =
    availableVariants.find(
      variant => variant.id === preferredVariantId
    ) ?? availableVariants[0];

  const originalPrice = Number(product.price);
  const discountPercent = Number(product.discount_percent ?? 0);

  if (
    !Number.isFinite(originalPrice) ||
    !Number.isFinite(discountPercent) ||
    discountPercent < 0 ||
    discountPercent > 100
  ) {
    throw new Error(`Invalid price or discount for ${product.name}.`);
  }

  const finalPrice =
    originalPrice * (100 - discountPercent) / 100;

  return {
    productId: product.id,
    variantId: selectedVariant.id,
    name: product.name,
    price: finalPrice,
    originalPrice,
    discountPercent,
    image: product.image_url,
    size: selectedVariant.size,
    color: selectedVariant.color,
    quantity: Math.min(quantity, Number(selectedVariant.stock)),
    stock: Number(selectedVariant.stock),
    variants
  };
}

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
  const [finalSubtotal, setFinalSubtotal] = useState(0);

  const formatPrice = (price: number) =>
    `৳${Number(price).toLocaleString("en-BD", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    })}`;

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const totalSavings = items.reduce(
    (sum, item) =>
      sum + (item.originalPrice - item.price) * item.quantity,
    0
  );

  // Delivery Charge
  const deliveryCharge =
    division === "Dhaka" ? 70 : division ? 140 : 0;

  const grandTotal = subtotal + deliveryCharge;

  // Available sizes
  function getAvailableSizes(item: CheckoutItem) {
    const variants = Array.isArray(item.variants)
      ? item.variants
      : [];

    return Array.from(
      new Set(
        variants
          .filter(v => Number(v.stock) > 0)
          .map(v => v.size)
      )
    );
  }

  // Available colors
  function getAvailableColors(item: CheckoutItem) {
    const variants = Array.isArray(item.variants)
      ? item.variants
      : [];

    return Array.from(
      new Set(
        variants
          .filter(
            v =>
              Number(v.stock) > 0 &&
              v.size === item.size
          )
          .map(v => v.color)
      )
    );
  }

  // Update size
  function updateSize(index: number, newSize: string) {
    setItems(current =>
      current.map((item, i) => {
        if (i !== index) return item;

        const variants = Array.isArray(item.variants)
          ? item.variants
          : [];

        const matchingVariants = variants.filter(
          v =>
            v.size === newSize &&
            Number(v.stock) > 0
        );

        if (matchingVariants.length === 0) return item;

        const selectedVariant =
          matchingVariants.find(
            v => v.color === item.color
          ) ?? matchingVariants[0];

        const newStock = Number(selectedVariant.stock);

        return {
          ...item,
          variantId: selectedVariant.id,
          size: selectedVariant.size,
          color: selectedVariant.color,
          stock: newStock,
          quantity: Math.min(item.quantity, newStock)
        };
      })
    );
  }

  // Update color
  function updateColor(index: number, newColor: string) {
    setItems(current =>
      current.map((item, i) => {
        if (i !== index) return item;

        const variants = Array.isArray(item.variants)
          ? item.variants
          : [];

        const matchingVariant = variants.find(
          v =>
            v.size === item.size &&
            v.color === newColor &&
            Number(v.stock) > 0
        );

        if (!matchingVariant) return item;

        const newStock = Number(matchingVariant.stock);

        return {
          ...item,
          variantId: matchingVariant.id,
          size: matchingVariant.size,
          color: matchingVariant.color,
          stock: newStock,
          quantity: Math.min(item.quantity, newStock)
        };
      })
    );
  }

  // Update quantity
  function updateQuantity(index: number, change: number) {
    setItems(current =>
      current.map((item, i) => {
        if (i !== index) return item;

        const newQuantity = item.quantity + change;

        if (newQuantity < 1) return item;
        if (newQuantity > item.stock) return item;
        if (newQuantity > 100) return item;

        return {
          ...item,
          quantity: newQuantity
        };
      })
    );
  }

  useEffect(() => {
    let active = true;

    async function loadCheckout() {
      const supabase = createClient();

      const params = new URLSearchParams(
        window.location.search
      );

      const productId = params.get("product");
      const variantId = params.get("variant");

      try {
        // ORDER NOW
        if (productId && variantId) {
          const [productResult, variantsResult] =
            await Promise.all([
              supabase
                .from("products")
                .select("id,name,price,discount_percent,image_url")
                .eq("id", productId)
                .eq("is_active", true)
                .single(),

              supabase
                .from("product_variants")
                .select("id,product_id,size,color,stock")
                .eq("product_id", productId)
            ]);

          if (productResult.error) {
            throw new Error(productResult.error.message);
          }

          if (variantsResult.error) {
            throw new Error(variantsResult.error.message);
          }

          const checkoutItem = makeCheckoutItem(
            productResult.data as DbProduct,
            (variantsResult.data ?? []) as VariantOption[],
            variantId,
            1
          );

          if (!active) return;

          setItems([checkoutItem]);
          return;
        }

        // ORDER LIST
        const saved = localStorage.getItem("fashion_order_list");

        if (!saved) {
          throw new Error("Your Order List is empty.");
        }

        const savedItems: OrderItem[] = JSON.parse(saved);

        if (!Array.isArray(savedItems) || savedItems.length === 0) {
          throw new Error("Your Order List is empty.");
        }

        const loadedItems: CheckoutItem[] = [];

        for (const item of savedItems) {
          if (
            !Number.isInteger(Number(item.quantity)) ||
            Number(item.quantity) < 1 ||
            Number(item.quantity) > 100
          ) {
            throw new Error(`Invalid quantity for ${item.name}.`);
          }

          const [productResult, variantsResult] =
            await Promise.all([
              supabase
                .from("products")
                .select("id,name,price,discount_percent,image_url")
                .eq("id", item.productId)
                .eq("is_active", true)
                .single(),

              supabase
                .from("product_variants")
                .select("id,product_id,size,color,stock")
                .eq("product_id", item.productId)
            ]);

          if (productResult.error) {
            throw new Error(
              `Product "${item.name}" could not be loaded.`
            );
          }

          if (variantsResult.error) {
            throw new Error(
              `Variants for "${item.name}" could not be loaded.`
            );
          }

          loadedItems.push(
            makeCheckoutItem(
              productResult.data as DbProduct,
              (variantsResult.data ?? []) as VariantOption[],
              item.variantId,
              Number(item.quantity)
            )
          );
        }

        if (active) {
          setItems(loadedItems);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load checkout."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCheckout();

    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setError("");

    if (!items.length) {
      setError("No products found.");
      return;
    }

    if (
      !customerName.trim() ||
      !phone.trim() ||
      !division ||
      !district ||
      !address.trim()
    ) {
      setError("Please fill in all customer information.");
      return;
    }

    if (!/^[0-9+\-\s]{10,15}$/.test(phone.trim())) {
      setError("Please enter a valid mobile number.");
      return;
    }

    if (
      paymentMethod !== "cash_on_delivery" &&
      !transactionId.trim()
    ) {
      setError("Please enter your Transaction ID.");
      return;
    }

    if (
      paymentMethod !== "cash_on_delivery" &&
      !/^[A-Za-z0-9-]{4,100}$/.test(transactionId.trim())
    ) {
      setError("Please enter a valid Transaction ID.");
      return;
    }

    for (const item of items) {
      if (
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 100 ||
        item.quantity > item.stock
      ) {
        setError(
          `${item.name}: Available stock is ${item.stock}.`
        );
        return;
      }

      if (!item.variantId) {
        setError(
          `Please select a valid size and color for ${item.name}.`
        );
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

      const { data, error: orderError } =
        await supabase.rpc(
          "place_multi_item_order",
          {
            p_customer_name: customerName.trim(),
            p_phone: phone.trim(),
            p_division: division,
            p_district: district,
            p_address: address.trim(),
            p_items: orderItems,
            p_payment_method: paymentMethod,
            p_transaction_id:
              paymentMethod === "cash_on_delivery"
                ? null
                : transactionId.trim()
          }
        );

      if (orderError) {
        throw new Error(orderError.message);
      }

      const result = Array.isArray(data)
        ? data[0]
        : data;

      if (!result?.order_number) {
        throw new Error(
          "Order number was not returned. Please contact the store before trying again."
        );
      }

      setOrderNumber(result.order_number);
      setFinalSubtotal(subtotal);
      setFinalTotal(grandTotal);
      setFinalDelivery(deliveryCharge);

      const params = new URLSearchParams(
        window.location.search
      );

      if (!params.get("product") && !params.get("variant")) {
        localStorage.removeItem("fashion_order_list");

        window.dispatchEvent(
          new Event("orderListUpdated")
        );
      }

      setSuccess(true);
    } catch (err) {
      console.error("CHECKOUT ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to place order."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // LOADING
  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f8f3eb]">
        Loading checkout...
      </main>
    );
  }

  // SUCCESS
  if (success) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f8f3eb] px-5 text-[#49382c]">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow">
          <div className="text-6xl">✅</div>

          <h1 className="mt-5 text-2xl font-bold">
            Order Successful!
          </h1>

          <p className="mt-3 text-[#796858]">
            Your order has been received successfully.
          </p>

          <div className="mt-5 rounded-lg bg-[#f8f3eb] p-4">
            <p className="text-sm text-[#796858]">
              Your Order Number
            </p>

            <p className="mt-1 text-xl font-bold">
              {orderNumber}
            </p>
          </div>

          <div className="mt-4 space-y-2 text-left">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <b>{formatPrice(finalSubtotal)}</b>
            </div>

            <div className="flex justify-between">
              <span>Delivery Charge</span>
              <b>{formatPrice(finalDelivery)}</b>
            </div>

            <div className="flex justify-between border-t pt-3 text-lg">
              <span>Grand Total</span>
              <b>{formatPrice(finalTotal)}</b>
            </div>
          </div>

          <p className="mt-4 font-semibold">
            Order Status: Pending
          </p>

          <a
            href="/"
            className="mt-7 block rounded-md bg-[#49382c] py-3 font-semibold text-white"
          >
            Continue Shopping
          </a>
        </div>
      </main>
    );
  }

  // EMPTY OR ERROR
  if (error && items.length === 0) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f8f3eb] px-5">
        <div className="w-full max-w-md rounded-xl bg-white p-8 text-center shadow">
          <p className="text-red-600">{error}</p>

          <a
            href="/order-list"
            className="mt-5 inline-block font-semibold underline"
          >
            Back to Order List
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f3eb] px-4 py-10 text-[#49382c]">
      <div className="mx-auto max-w-5xl">

        <a
          href="/order-list"
          className="font-semibold text-[#a77b55]"
        >
          ← Back to Order List
        </a>

        <h1 className="mb-8 mt-5 text-3xl font-bold">
          Checkout
        </h1>

        <div className="grid gap-8 md:grid-cols-2">

          {/* ORDER SUMMARY */}
          <section className="rounded-2xl bg-white p-5 shadow-sm">

            <h2 className="mb-5 text-xl font-bold">
              Order Summary
            </h2>

            <div className="space-y-5">

              {items.map((item, index) => {
                const availableSizes = getAvailableSizes(item);
                const availableColors = getAvailableColors(item);

                return (
                  <div
                    key={`${item.productId}-${index}`}
                    className="border-b border-[#eadbc9] pb-5"
                  >

                    <div className="flex gap-4">

                      {/* PRODUCT IMAGE */}
                      <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#eadbc9] bg-[#faf6f0]">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-5xl">👕</span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">

                        <h3 className="font-bold text-base">
                          {item.name}
                        </h3>

                        {/* SIZE */}
                        <div className="mt-3">
                          <label className="mb-1 block text-xs font-semibold text-[#796858]">
                            Select Size
                          </label>

                          <select
                            value={item.size}
                            onChange={e =>
                              updateSize(index, e.target.value)
                            }
                            disabled={availableSizes.length === 0}
                            className="w-full rounded-md border border-[#d8c7b5] bg-white px-2 py-2 text-sm disabled:bg-gray-100"
                          >
                            {availableSizes.map(size => (
                              <option key={size} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* COLOR */}
                        <div className="mt-2">
                          <label className="mb-1 block text-xs font-semibold text-[#796858]">
                            Select Color
                          </label>

                          <select
                            value={item.color}
                            onChange={e =>
                              updateColor(index, e.target.value)
                            }
                            disabled={availableColors.length === 0}
                            className="w-full rounded-md border border-[#d8c7b5] bg-white px-2 py-2 text-sm disabled:bg-gray-100"
                          >
                            {availableColors.map(color => (
                              <option key={color} value={color}>
                                {color}
                              </option>
                            ))}
                          </select>
                        </div>

                      </div>
                    </div>

                    {/* PRICE AND STOCK */}
                    <div className="mt-4 rounded-lg bg-[#faf6f0] p-3">

                      {/* QUANTITY */}
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold">
                          Quantity
                        </span>

                        <div className="flex items-center gap-3">

                          <button
                            type="button"
                            onClick={() => updateQuantity(index, -1)}
                            disabled={item.quantity <= 1}
                            aria-label="Decrease quantity"
                            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#d8c7b5] bg-white text-xl font-bold disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            −
                          </button>

                          <strong className="min-w-6 text-center text-base">
                            {item.quantity}
                          </strong>

                          <button
                            type="button"
                            onClick={() => updateQuantity(index, 1)}
                            disabled={
                              item.quantity >= item.stock ||
                              item.quantity >= 100
                            }
                            aria-label="Increase quantity"
                            className="flex h-9 w-9 items-center justify-center rounded-md bg-[#49382c] text-xl font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            +
                          </button>

                        </div>
                      </div>

                      <div className="mt-3 flex justify-between text-sm">
                        <span>Available Stock</span>
                        <strong>{item.stock}</strong>
                      </div>

                      {item.discountPercent > 0 ? (
                        <div className="mt-3 space-y-1">

                          <p className="text-sm text-gray-500 line-through">
                            Original Price: {formatPrice(item.originalPrice)}
                          </p>

                          <p className="text-sm font-semibold text-green-700">
                            Discount: {item.discountPercent}%
                          </p>

                          <div className="flex justify-between">
                            <span className="font-semibold">
                              Final Price
                            </span>

                            <strong>
                              {formatPrice(item.price)}
                            </strong>
                          </div>

                          <div className="flex justify-between border-t border-[#eadbc9] pt-2 text-base font-bold">
                            <span>Total</span>
                            <span>
                              {formatPrice(item.price * item.quantity)}
                            </span>
                          </div>

                        </div>
                      ) : (
                        <div className="mt-3 space-y-2">
                          <div className="flex justify-between font-semibold">
                            <span>Unit Price</span>
                            <span>{formatPrice(item.price)}</span>
                          </div>

                          <div className="flex justify-between border-t border-[#eadbc9] pt-2 font-bold">
                            <span>Total</span>
                            <span>
                              {formatPrice(item.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      )}

                    </div>

                  </div>
                );
              })}

            </div>

            {/* ORDER TOTALS */}
            <div className="mt-6 border-t border-[#eadbc9] pt-5 space-y-3">

              <div className="flex justify-between">
                <span>Total Products</span>
                <span>{items.length}</span>
              </div>

              <div className="flex justify-between">
                <span>Total Quantity</span>
                <span>
                  {items.reduce(
                    (sum, item) => sum + item.quantity,
                    0
                  )}
                </span>
              </div>

              {totalSavings > 0 && (
                <div className="flex justify-between font-semibold text-green-700">
                  <span>You Save</span>
                  <span>{formatPrice(totalSavings)}</span>
                </div>
              )}

              <div className="flex justify-between">
                <span>Subtotal (After Discount)</span>
                <span>{formatPrice(subtotal)}</span>
              </div>

              {/* DELIVERY RATES */}
              <div className="rounded-xl border border-[#eadbc9] bg-[#faf6f0] p-4">

                <h3 className="mb-3 font-bold text-[#49382c]">
                  Delivery Charge Rates
                </h3>

                <div className="flex justify-between text-sm">
                  <span>Inside Dhaka</span>
                  <strong>{formatPrice(70)}</strong>
                </div>

                <div className="mt-2 flex justify-between text-sm">
                  <span>Outside Dhaka</span>
                  <strong>{formatPrice(140)}</strong>
                </div>

              </div>

              {/* SELECTED DELIVERY CHARGE */}
              <div className="flex justify-between gap-3 font-semibold">
                <span>
                  {division === "Dhaka"
                    ? "Delivery Charge (Inside Dhaka)"
                    : division
                    ? "Delivery Charge (Outside Dhaka)"
                    : "Delivery Charge"}
                </span>

                <span className="text-right">
                  {division
                    ? formatPrice(deliveryCharge)
                    : "Select Division"}
                </span>
              </div>

              {/* GRAND TOTAL */}
              <div className="flex justify-between border-t border-[#eadbc9] pt-3 text-xl font-bold">
                <span>Grand Total</span>
                <span>{formatPrice(grandTotal)}</span>
              </div>

              <p className="text-xs text-[#796858]">
                Select your Division to calculate the correct delivery charge.
              </p>

            </div>
          </section>

          {/* CUSTOMER INFORMATION */}
          <section className="rounded-2xl bg-white p-6 shadow-sm">

            <h2 className="mb-5 text-xl font-bold">
              Customer Information
            </h2>

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Customer Name
                </label>

                <input
                  required
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-md border border-[#d8c7b5] p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Mobile Number
                </label>

                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full rounded-md border border-[#d8c7b5] p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Division
                </label>

                <select
                  required
                  value={division}
                  onChange={e => {
                    setDivision(e.target.value);
                    setDistrict("");
                  }}
                  className="w-full rounded-md border border-[#d8c7b5] bg-white p-3"
                >
                  <option value="">Select Division</option>

                  {Object.keys(districtsByDivision).map(name => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  District
                </label>

                <select
                  required
                  value={district}
                  onChange={e => setDistrict(e.target.value)}
                  disabled={!division}
                  className="w-full rounded-md border border-[#d8c7b5] bg-white p-3 disabled:bg-gray-100"
                >
                  <option value="">Select District</option>

                  {division &&
                    districtsByDivision[division].map(name => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Detailed Delivery Address
                </label>

                <textarea
                  required
                  rows={4}
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="House number, road, area, thana, etc."
                  className="w-full rounded-md border border-[#d8c7b5] p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Payment Method
                </label>

                <select
                  value={paymentMethod}
                  onChange={e => {
                    setPaymentMethod(e.target.value);
                    setTransactionId("");
                  }}
                  className="w-full rounded-md border border-[#d8c7b5] bg-white p-3"
                >
                  <option value="cash_on_delivery">
                    Cash on Delivery
                  </option>

                  <option value="bkash">
                    bKash Personal
                  </option>

                  <option value="nagad">
                    Nagad Personal
                  </option>
                </select>
              </div>

              {paymentMethod !== "cash_on_delivery" && (
                <div className="rounded-lg border border-[#eadbc9] bg-[#faf6f0] p-4 space-y-3">

                  <p className="font-semibold">
                    {paymentMethod === "bkash"
                      ? "bKash Personal Payment"
                      : "Nagad Personal Payment"}
                  </p>

                  <p className="text-sm">
                    Send Money to this number:
                  </p>

                  <div className="flex items-center justify-between gap-2 rounded-md bg-white p-3">
                    <strong className="text-lg tracking-wide">
                      01701921201
                    </strong>

                    <button
                      type="button"
                      onClick={() =>
                        navigator.clipboard.writeText("01701921201")
                      }
                      className="rounded bg-[#ead8c5] px-3 py-2 text-sm font-semibold"
                    >
                      Copy
                    </button>
                  </div>

                  <p className="text-xs text-[#796858]">
                    After completing the payment, enter your Transaction ID below. Your payment will be verified by the admin.
                  </p>

                  <div>
                    <label className="mb-2 block text-sm font-semibold">
                      Transaction ID
                    </label>

                    <input
                      required
                      value={transactionId}
                      onChange={e => setTransactionId(e.target.value)}
                      placeholder="Enter Transaction ID"
                      className="w-full rounded-md border border-[#d8c7b5] p-3"
                    />
                  </div>

                </div>
              )}

              {error && (
                <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                  <strong>Order Failed:</strong>

                  <p className="mt-1 break-words">
                    {error}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || items.length === 0}
                className="w-full rounded-md bg-[#49382c] py-4 font-semibold text-white hover:bg-[#75553e] disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                {submitting
                  ? "Placing Order..."
                  : "Place Order"}
              </button>

            </form>
          </section>

        </div>
      </div>
    </main>
  );
}