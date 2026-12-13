"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
  price: number;
  category_id: string | null;
  image_url: string | null;
  is_active: boolean;
};

type Category = {
  id: string;
  name: string;
  is_active: boolean;
};

type ProductVariant = {
  id: string;
  product_id: string;
  size: string;
  color: string;
  stock: number;
};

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

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);

  const [storeName, setStoreName] = useState("My Fashion Store");
  const [storeEmail, setStoreEmail] = useState("");
  const [storePhone, setStorePhone] = useState("");
  const [storeAddress, setStoreAddress] = useState("");

  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [orderCount, setOrderCount] = useState(0);
  const [addedMessage, setAddedMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const supabase = createClient();

    async function loadStore() {
      setLoading(true);
      setError("");

      const [
        productResult,
        categoryResult,
        variantResult,
        settingsResult,
      ] = await Promise.all([
        supabase
          .from("products")
          .select("id, name, price, category_id, image_url, is_active")
          .eq("is_active", true)
          .order("created_at", { ascending: false }),

        supabase
          .from("categories")
          .select("id, name, is_active")
          .eq("is_active", true)
          .order("created_at", { ascending: false }),

        supabase
          .from("product_variants")
          .select("id, product_id, size, color, stock"),

        supabase
          .from("store_settings")
          .select("store_name, store_email, store_phone, store_address")
          .eq("id", 1)
          .maybeSingle(),
      ]);

      if (
        productResult.error ||
        categoryResult.error ||
        variantResult.error
      ) {
        setError(
          productResult.error?.message ||
          categoryResult.error?.message ||
          variantResult.error?.message ||
          "পণ্য লোড করা যায়নি।"
        );
      } else {
        setProducts(productResult.data || []);
        setCategories(categoryResult.data || []);
        setVariants(variantResult.data || []);
      }

      if (settingsResult.data) {
        setStoreName(settingsResult.data.store_name || "My Fashion Store");
        setStoreEmail(settingsResult.data.store_email || "");
        setStorePhone(settingsResult.data.store_phone || "");
        setStoreAddress(settingsResult.data.store_address || "");
      }

      setLoading(false);
    }

    loadStore();

    try {
      const saved = localStorage.getItem("fashion_order_list");
      if (saved) {
        const items: OrderItem[] = JSON.parse(saved);
        setOrderCount(
          items.reduce((sum, item) => sum + item.quantity, 0)
        );
      }
    } catch {
      setOrderCount(0);
    }
  }, []);

  const formatPrice = (price: number) =>
    `৳${Number(price).toLocaleString("en-BD")}`;

  const getCategoryName = (categoryId: string | null) =>
    categories.find((category) => category.id === categoryId)?.name ||
    "Fashion";

  const whatsappNumber = storePhone.replace(/\D/g, "").replace(/^0/, "880");

  const whatsappLink = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        `Hello ${storeName}, I want to know more about your products.`
      )}`
    : "";

  function addToOrderList(product: Product, variant: ProductVariant) {
    try {
      const saved = localStorage.getItem("fashion_order_list");
      const items: OrderItem[] = saved ? JSON.parse(saved) : [];

      const existingIndex = items.findIndex(
        (item) => item.variantId === variant.id
      );

      if (existingIndex >= 0) {
        if (items[existingIndex].quantity >= variant.stock) {
          setAddedMessage("দুঃখিত! পর্যাপ্ত স্টক নেই।");
          return;
        }

        items[existingIndex].quantity += 1;
      } else {
        items.push({
          productId: product.id,
          variantId: variant.id,
          name: product.name,
          price: Number(product.price),
          image: product.image_url,
          size: variant.size,
          color: variant.color,
          quantity: 1,
        });
      }

      localStorage.setItem("fashion_order_list", JSON.stringify(items));

      setOrderCount(
        items.reduce((sum, item) => sum + item.quantity, 0)
      );

      setAddedMessage(`${product.name} Order List-এ যোগ হয়েছে!`);

      setTimeout(() => setAddedMessage(""), 2500);
    } catch {
      setAddedMessage("পণ্য যোগ করা যায়নি। আবার চেষ্টা করো।");
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f3eb] text-[#49382c]">

      {/* Fixed Order List Button */}
      <a
        href="/order-list"
        className="fixed right-3 top-3 z-50 flex items-center gap-2 rounded-full border-2 border-white bg-[#49382c] px-4 py-3 font-bold text-white shadow-xl transition hover:bg-[#75553e] sm:right-6 sm:top-5"
      >
        <span className="text-xl">🛍️</span>
        <span>Order List</span>
        <span className="flex h-7 min-w-7 items-center justify-center rounded-full bg-[#f1c9a5] px-2 text-sm font-bold text-[#49382c]">
          {orderCount}
        </span>
      </a>

      <div className="bg-[#49382c] py-2 text-center text-sm text-white">
        Welcome to {storeName} | New Collection Available
      </div>

      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-6">
        <h1 className="text-2xl font-bold tracking-wide uppercase">
          {storeName}
        </h1>

        <nav className="flex flex-wrap items-center gap-5 text-sm font-medium">
          <a href="#" className="hover:text-[#a77b55]">Home</a>
          <a href="#products" className="hover:text-[#a77b55]">Shop</a>
          <a href="#categories" className="hover:text-[#a77b55]">Categories</a>
          <a href="#footer" className="hover:text-[#a77b55]">Contact</a>
        </nav>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          {whatsappLink && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-[#25D366] px-4 py-2 font-semibold text-white hover:bg-[#1da851]"
            >
              WhatsApp
            </a>
          )}
        </div>
      </header>

      {addedMessage && (
        <div className="mx-auto max-w-7xl px-6">
          <p className="rounded-lg bg-green-100 p-3 text-center font-semibold text-green-800">
            {addedMessage}
          </p>
        </div>
      )}

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-16 md:grid-cols-2">
        <div>
          <p className="mb-4 font-semibold uppercase tracking-[0.3em] text-[#a77b55]">
            New Season Collection
          </p>

          <h2 className="text-5xl font-bold leading-tight md:text-6xl">
            Discover Your
            <span className="block text-[#a77b55]">Unique Style</span>
          </h2>

          <p className="my-6 max-w-lg text-lg leading-8 text-[#796858]">
            Explore modern fashion, timeless designs and quality clothing
            for every occasion.
          </p>

          <a
            href="#products"
            className="inline-block rounded-md bg-[#49382c] px-8 py-4 font-semibold text-white hover:bg-[#75553e]"
          >
            SHOP NOW →
          </a>
        </div>

        <div className="flex min-h-80 items-center justify-center rounded-2xl bg-[#e8d8c5] p-10 text-center">
          <div>
            <p className="text-6xl">👗</p>
            <p className="mt-5 text-2xl font-bold">Fashion Starts Here</p>
            <p className="mt-2 text-[#796858]">
              Style • Comfort • Quality
            </p>
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-7xl px-6 py-12">
        <h2 className="mb-8 text-center text-3xl font-bold">
          Shop By Category
        </h2>

        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
          {categories.map((category) => (
            <a
              key={category.id}
              href="#products"
              className="rounded-xl bg-[#eadbc9] p-8 text-center font-semibold transition hover:bg-[#dfc8ad]"
            >
              {category.name}
            </a>
          ))}
        </div>
      </section>

      <section id="products" className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="mb-3 text-center text-3xl font-bold">
          Featured Products
        </h2>

        <p className="mb-10 text-center text-[#796858]">
          Explore our latest collection
        </p>

        {loading ? (
          <p className="py-10 text-center">Products loading...</p>
        ) : error ? (
          <p className="py-10 text-center text-red-600">{error}</p>
        ) : products.length === 0 ? (
          <p className="py-10 text-center">
            এখনো কোনো পণ্য যোগ করা হয়নি।
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => {
              const productVariants = variants.filter(
                (variant) => variant.product_id === product.id
              );

              const availableVariants = productVariants.filter(
                (variant) => variant.stock > 0
              );

              const sizes = [...new Set(
                availableVariants.map((variant) => variant.size)
              )];

              const selectedSize =
                selectedSizes[product.id] || sizes[0] || "";

              const colors = [...new Set(
                availableVariants
                  .filter((variant) => variant.size === selectedSize)
                  .map((variant) => variant.color)
              )];

              const selectedColor =
                selectedColors[product.id] || colors[0] || "";

              const selectedVariant = availableVariants.find(
                (variant) =>
                  variant.size === selectedSize &&
                  variant.color === selectedColor
              );

              return (
                <div
                  key={product.id}
                  className="overflow-hidden rounded-xl bg-white shadow-sm"
                >
                  <div className="flex h-52 items-center justify-center bg-[#eadbc9]">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span className="text-6xl">👕</span>
                    )}
                  </div>

                  <div className="p-5">
                    <p className="text-xs text-[#a77b55]">
                      {getCategoryName(product.category_id)}
                    </p>

                    <h3 className="mt-2 font-bold">{product.name}</h3>

                    <p className="mt-3 text-lg font-bold">
                      {formatPrice(product.price)}
                    </p>

                    {availableVariants.length > 0 ? (
                      <>
                        <div className="mt-4">
                          <label className="mb-2 block text-sm font-semibold">
                            Select Size
                          </label>

                          <select
                            value={selectedSize}
                            onChange={(e) => {
                              const newSize = e.target.value;

                              setSelectedSizes((prev) => ({
                                ...prev,
                                [product.id]: newSize,
                              }));

                              const firstColor = availableVariants.find(
                                (v) => v.size === newSize
                              )?.color || "";

                              setSelectedColors((prev) => ({
                                ...prev,
                                [product.id]: firstColor,
                              }));
                            }}
                            className="w-full rounded-md border border-[#d8c7b5] p-3"
                          >
                            {sizes.map((size) => (
                              <option key={size} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="mt-3">
                          <label className="mb-2 block text-sm font-semibold">
                            Select Color
                          </label>

                          <select
                            value={selectedColor}
                            onChange={(e) =>
                              setSelectedColors((prev) => ({
                                ...prev,
                                [product.id]: e.target.value,
                              }))
                            }
                            className="w-full rounded-md border border-[#d8c7b5] p-3"
                          >
                            {colors.map((color) => (
                              <option key={color} value={color}>
                                {color}
                              </option>
                            ))}
                          </select>
                        </div>

                        <p className="mt-3 text-sm font-semibold text-green-700">
                          Available Stock: {selectedVariant?.stock ?? 0}
                        </p>

                        {selectedVariant && (
                          <>
                            <button
                              onClick={() =>
                                addToOrderList(product, selectedVariant)
                              }
                              className="mt-4 w-full rounded-md bg-[#a77b55] py-3 font-semibold text-white hover:bg-[#86603f]"
                            >
                              + Add Order
                            </button>

                            <a
                              href={`/checkout?product=${encodeURIComponent(product.id)}&variant=${encodeURIComponent(selectedVariant.id)}`}
                              className="mt-2 block w-full rounded-md bg-[#49382c] py-3 text-center font-semibold text-white hover:bg-[#75553e]"
                            >
                              Order Now
                            </a>
                          </>
                        )}
                      </>
                    ) : (
                      <div className="mt-4">
                        <p className="text-sm text-red-600">
                          বর্তমানে এই পণ্যের কোনো স্টক নেই।
                        </p>

                        <button
                          disabled
                          className="mt-4 w-full cursor-not-allowed rounded-md bg-gray-400 py-3 font-semibold text-white"
                        >
                          Out of Stock
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <footer
        id="footer"
        className="bg-[#49382c] px-6 py-10 text-center text-white"
      >
        <h2 className="text-2xl font-bold uppercase">{storeName}</h2>

        <p className="mt-3 text-sm text-[#e8d8c5]">
          Your Style, Your Choice.
        </p>

        <div className="mx-auto mt-6 max-w-xl space-y-2 text-sm text-[#e8d8c5]">
          {storeEmail && (
            <p>
              Email: <a href={`mailto:${storeEmail}`} className="hover:underline">{storeEmail}</a>
            </p>
          )}

          {storePhone && (
            <p>
              Phone: <a href={`tel:${storePhone}`} className="hover:underline">{storePhone}</a>
            </p>
          )}

          {storeAddress && (
            <p>Address: {storeAddress}</p>
          )}
        </div>

        {whatsappLink && (
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-block rounded-md bg-[#25D366] px-6 py-3 font-semibold text-white hover:bg-[#1da851]"
          >
            Chat with us on WhatsApp
          </a>
        )}

        <p className="mt-6 text-xs text-[#d1bda8]">
          © 2026 {storeName}. All rights reserved.
        </p>
      </footer>

    </main>
  );
}