"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
  price: number;
  discount_percent: number;
  image_url: string | null;
  image_urls: string[] | null;
  is_active: boolean;
};

type ProductVariant = {
  id: string;
  product_id: string;
  size: string;
  color: string;
  stock: number;
};

const WISHLIST_KEY = "smb_shops_wishlist";
const ORDER_KEY = "fashion_order_list";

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

export default function WishlistPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setWishlistIds(parsed);
      }
    } catch {
      setWishlistIds([]);
    }
  }, []);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);

      const [productResult, variantResult] = await Promise.all([
        supabase
          .from("products")
          .select(
            "id, name, price, discount_percent, image_url, image_urls, is_active"
          )
          .eq("is_active", true),

        supabase
          .from("product_variants")
          .select("id, product_id, size, color, stock"),
      ]);

      if (!productResult.error) {
        setProducts(productResult.data || []);
      }

      if (!variantResult.error) {
        setVariants(variantResult.data || []);
      }

      setLoading(false);
    }

    loadProducts();
  }, [supabase]);

  function showMessage(text: string) {
    setMessage(text);
    setTimeout(() => setMessage(""), 2500);
  }

  function removeFromWishlist(productId: string) {
    const updated = wishlistIds.filter((id) => id !== productId);
    setWishlistIds(updated);
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(updated));
    showMessage("Wishlist থেকে পণ্য সরানো হয়েছে।");
  }

  function getImage(product: Product) {
    const images = (product.image_urls || []).filter(
      (url) => typeof url === "string" && url.trim() !== ""
    );

    return images[0] || product.image_url || null;
  }

  function formatPrice(price: number) {
    return `৳${Number(price).toLocaleString("en-BD")}`;
  }

  function addToOrderList(
    product: Product,
    variant: ProductVariant
  ) {
    try {
      const saved = localStorage.getItem(ORDER_KEY);
      const items: OrderItem[] = saved ? JSON.parse(saved) : [];

      const existingIndex = items.findIndex(
        (item) => item.variantId === variant.id
      );

      const discount = Math.min(
        100,
        Math.max(0, Number(product.discount_percent) || 0)
      );

      const finalPrice =
        Number(product.price) * (1 - discount / 100);

      if (existingIndex >= 0) {
        if (items[existingIndex].quantity >= variant.stock) {
          showMessage("দুঃখিত! পর্যাপ্ত স্টক নেই।");
          return;
        }

        items[existingIndex].quantity += 1;
      } else {
        items.push({
          productId: product.id,
          variantId: variant.id,
          name: product.name,
          price: Math.round(finalPrice * 100) / 100,
          image: getImage(product),
          size: variant.size,
          color: variant.color,
          quantity: 1,
        });
      }

      localStorage.setItem(ORDER_KEY, JSON.stringify(items));
      showMessage("পণ্যটি Order List-এ যোগ হয়েছে!");
    } catch {
      showMessage("পণ্য যোগ করা যায়নি। আবার চেষ্টা করো।");
    }
  }

  const wishlistProducts = products.filter((product) =>
    wishlistIds.includes(product.id)
  );

  return (
    <main className="min-h-screen bg-[#f8f3eb] text-[#49382c]">
      <header className="bg-[#49382c] px-4 py-4 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="text-xl font-extrabold">
            SMB <span className="text-[#f1c9a5]">Shops</span>
          </Link>

          <Link
            href="/"
            className="rounded-lg bg-white/15 px-4 py-2 text-sm font-bold hover:bg-white/25"
          >
            ← Continue Shopping
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-3 py-7 sm:px-6">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-extrabold sm:text-3xl">
            ❤️ My Wishlist
          </h1>
          <p className="mt-2 text-sm text-[#796858]">
            তোমার পছন্দের পণ্যগুলো এখানে সংরক্ষিত থাকবে।
          </p>
        </div>

        {message && (
          <p className="mb-4 rounded-lg bg-green-100 p-3 text-center text-sm font-semibold text-green-800">
            {message}
          </p>
        )}

        {loading ? (
          <p className="py-12 text-center">পণ্য লোড হচ্ছে...</p>
        ) : wishlistProducts.length === 0 ? (
          <div className="rounded-xl border border-[#eadbc9] bg-white p-10 text-center shadow-sm">
            <p className="text-5xl">♡</p>
            <h2 className="mt-3 text-xl font-bold">
              তোমার Wishlist এখন খালি
            </h2>
            <p className="mt-2 text-sm text-[#796858]">
              পছন্দের পণ্যের Wishlist বাটনে চাপ দিলে এখানে দেখতে পাবে।
            </p>
            <Link
              href="/"
              className="mt-5 inline-block rounded-lg bg-[#49382c] px-6 py-3 text-sm font-bold text-white hover:bg-[#75553e]"
            >
              Shop Now
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-bold">
                Saved Products: {wishlistProducts.length}
              </p>

              <button
                onClick={() => {
                  setWishlistIds([]);
                  localStorage.setItem(WISHLIST_KEY, JSON.stringify([]));
                  showMessage("Wishlist খালি করা হয়েছে।");
                }}
                className="text-xs font-bold text-red-600 hover:underline"
              >
                Clear Wishlist
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {wishlistProducts.map((product) => {
                const availableVariants = variants.filter(
                  (variant) =>
                    variant.product_id === product.id &&
                    variant.stock > 0
                );

                const sizes = [
                  ...new Set(
                    availableVariants.map((variant) => variant.size)
                  ),
                ];

                const selectedSize =
                  selectedSizes[product.id] || sizes[0] || "";

                const colors = [
                  ...new Set(
                    availableVariants
                      .filter(
                        (variant) => variant.size === selectedSize
                      )
                      .map((variant) => variant.color)
                  ),
                ];

                const selectedColor =
                  selectedColors[product.id] &&
                  colors.includes(selectedColors[product.id])
                    ? selectedColors[product.id]
                    : colors[0] || "";

                const selectedVariant = availableVariants.find(
                  (variant) =>
                    variant.size === selectedSize &&
                    variant.color === selectedColor
                );

                const discount = Math.min(
                  100,
                  Math.max(0, Number(product.discount_percent) || 0)
                );

                const finalPrice =
                  Number(product.price) * (1 - discount / 100);

                const image = getImage(product);

                return (
                  <div
                    key={product.id}
                    className="overflow-hidden rounded-lg border border-[#eadbc9] bg-white shadow-sm"
                  >
                    <div className="relative flex h-40 items-center justify-center bg-[#f3eee7] sm:h-48">
                      {image ? (
                        <img
                          src={image}
                          alt={product.name}
                          className="h-full w-full object-contain p-2"
                        />
                      ) : (
                        <span className="text-5xl">👕</span>
                      )}

                      {discount > 0 && (
                        <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2 py-1 text-[10px] font-bold text-white">
                          {discount}% OFF
                        </span>
                      )}
                    </div>

                    <div className="p-2">
                      <h2 className="line-clamp-2 min-h-9 text-xs font-bold sm:text-sm">
                        {product.name}
                      </h2>

                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <span className="text-sm font-extrabold text-[#a77b55]">
                          {formatPrice(finalPrice)}
                        </span>

                        {discount > 0 && (
                          <span className="text-[10px] text-gray-500 line-through">
                            {formatPrice(Number(product.price))}
                          </span>
                        )}
                      </div>

                      {availableVariants.length > 0 ? (
                        <>
                          <label className="mt-2 block text-[10px] font-bold">
                            Size
                          </label>

                          <select
                            value={selectedSize}
                            onChange={(e) => {
                              const newSize = e.target.value;
                              setSelectedSizes((prev) => ({
                                ...prev,
                                [product.id]: newSize,
                              }));

                              const firstColor =
                                availableVariants.find(
                                  (v) => v.size === newSize
                                )?.color || "";

                              setSelectedColors((prev) => ({
                                ...prev,
                                [product.id]: firstColor,
                              }));
                            }}
                            className="w-full rounded border border-[#d8c7b5] bg-white p-1 text-xs"
                          >
                            {sizes.map((size) => (
                              <option key={size} value={size}>
                                {size}
                              </option>
                            ))}
                          </select>

                          <label className="mt-2 block text-[10px] font-bold">
                            Color
                          </label>

                          <select
                            value={selectedColor}
                            onChange={(e) =>
                              setSelectedColors((prev) => ({
                                ...prev,
                                [product.id]: e.target.value,
                              }))
                            }
                            className="w-full rounded border border-[#d8c7b5] bg-white p-1 text-xs"
                          >
                            {colors.map((color) => (
                              <option key={color} value={color}>
                                {color}
                              </option>
                            ))}
                          </select>

                          <p className="mt-1 text-[10px] font-semibold text-green-700">
                            Stock: {selectedVariant?.stock ?? 0}
                          </p>

                          <button
                            disabled={!selectedVariant}
                            onClick={() => {
                              if (selectedVariant) {
                                addToOrderList(product, selectedVariant);
                              }
                            }}
                            className="mt-2 w-full rounded bg-[#a77b55] py-2 text-xs font-bold text-white hover:bg-[#86603f] disabled:bg-gray-400"
                          >
                            + Add Order
                          </button>

                          {selectedVariant && (
                            <Link
                              href={`/checkout?product=${encodeURIComponent(
                                product.id
                              )}&variant=${encodeURIComponent(
                                selectedVariant.id
                              )}`}
                              className="mt-2 block w-full rounded bg-[#49382c] py-2 text-center text-xs font-bold text-white hover:bg-[#75553e]"
                            >
                              Order Now
                            </Link>
                          )}
                        </>
                      ) : (
                        <p className="mt-3 text-xs font-semibold text-red-600">
                          বর্তমানে স্টক নেই।
                        </p>
                      )}

                      <button
                        onClick={() => removeFromWishlist(product.id)}
                        className="mt-3 w-full rounded border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-600 hover:bg-red-100"
                      >
                        ♡ Remove from Wishlist
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </main>
  );
}