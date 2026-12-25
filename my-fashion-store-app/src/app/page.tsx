"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Product = {
  id: string;
  name: string;
  price: number;
  discount_percent: number;
  category_id: string | null;
  image_url: string | null;
  image_urls: string[] | null;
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

const WISHLIST_KEY = "smb_shops_wishlist";
const RECENT_KEY = "smb_shops_recently_viewed";

export default function Home() {
  const supabase = useMemo(() => createClient(), []);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);

  const [storeName, setStoreName] = useState("SMB Shops");
  const [storeEmail, setStoreEmail] = useState("");
  const [storePhone, setStorePhone] = useState("01873938871");
  const [storeAddress, setStoreAddress] = useState("");

  const [aboutText, setAboutText] = useState("");
  const [coverImages, setCoverImages] = useState<string[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);

  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const [selectedImageIndexes, setSelectedImageIndexes] = useState<Record<string, number>>({});
  const [hoveredImageIndexes, setHoveredImageIndexes] = useState<Record<string, number>>({});

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchText, setSearchText] = useState("");

  const [orderCount, setOrderCount] = useState(0);
  const [addedMessage, setAddedMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likedProducts, setLikedProducts] = useState<string[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<string[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>([]);
  const [visitorId, setVisitorId] = useState("");

  const [viewerProductId, setViewerProductId] = useState<string | null>(null);
  const [viewerImageIndex, setViewerImageIndex] = useState(0);
  const [zoom, setZoom] = useState(1.2);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    let id = localStorage.getItem("smb_shops_visitor_id");

    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("smb_shops_visitor_id", id);
    }

    setVisitorId(id);
  }, []);

  useEffect(() => {
    try {
      const savedWishlist = localStorage.getItem(WISHLIST_KEY);
      if (savedWishlist) {
        const parsed = JSON.parse(savedWishlist);
        if (Array.isArray(parsed)) {
          setWishlistProducts(parsed.filter((id) => typeof id === "string"));
        }
      }

      const savedRecent = localStorage.getItem(RECENT_KEY);
      if (savedRecent) {
        const parsed = JSON.parse(savedRecent);
        if (Array.isArray(parsed)) {
          setRecentlyViewed(parsed.filter((id) => typeof id === "string").slice(0, 10));
        }
      }

      const savedLikes = localStorage.getItem("smb_shops_liked_products");
      if (savedLikes) {
        const parsed = JSON.parse(savedLikes);
        if (Array.isArray(parsed)) setLikedProducts(parsed);
      }

      const savedOrders = localStorage.getItem("fashion_order_list");
      if (savedOrders) {
        const items: OrderItem[] = JSON.parse(savedOrders);
        setOrderCount(items.reduce((sum, item) => sum + item.quantity, 0));
      }
    } catch {
      setWishlistProducts([]);
      setRecentlyViewed([]);
      setLikedProducts([]);
      setOrderCount(0);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadStore() {
      setLoading(true);
      setError("");

      try {
        const [
          productResult,
          categoryResult,
          variantResult,
          settingsResult,
          homepageResult,
          likesResult,
        ] = await Promise.all([
          supabase
            .from("products")
            .select("id, name, price, discount_percent, category_id, image_url, image_urls, is_active")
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

          supabase
            .from("homepage_settings")
            .select("about_text, cover_images, contact_phone")
            .eq("id", 1)
            .maybeSingle(),

          supabase.from("product_likes").select("product_id"),
        ]);

        if (!mounted) return;

        if (productResult.error || categoryResult.error || variantResult.error) {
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
          setStoreName(settingsResult.data.store_name || "SMB Shops");
          setStoreEmail(settingsResult.data.store_email || "");
          setStorePhone(settingsResult.data.store_phone || "01873938871");
          setStoreAddress(settingsResult.data.store_address || "");
        }

        if (homepageResult.data) {
          setAboutText(homepageResult.data.about_text || "");

          const covers = homepageResult.data.cover_images;
          setCoverImages(
            Array.isArray(covers)
              ? covers.filter((url): url is string => typeof url === "string" && url.trim() !== "")
              : []
          );

          setStorePhone(
            homepageResult.data.contact_phone ||
            settingsResult.data?.store_phone ||
            "01873938871"
          );
        }

        if (likesResult.data) {
          const counts: Record<string, number> = {};
          likesResult.data.forEach((item) => {
            counts[item.product_id] = (counts[item.product_id] || 0) + 1;
          });
          setLikeCounts(counts);
        }
      } catch (err) {
        console.error(err);
        if (mounted) setError("দোকানের তথ্য লোড করতে সমস্যা হয়েছে।");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadStore();

    return () => {
      mounted = false;
    };
  }, [supabase]);

  // Scroll করলে সামনে আসা প্রোডাক্ট Recently Viewed-এ যোগ হবে
  useEffect(() => {
    if (products.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const id = entry.target.getAttribute("data-product-id");
          if (!id) return;

          setRecentlyViewed((previous) => {
            const updated = [id, ...previous.filter((item) => item !== id)].slice(0, 10);
            localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
            return updated;
          });

          entry.target.classList.add("product-is-visible");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.35 }
    );

    document.querySelectorAll(".recently-viewed-card").forEach((element) => {
      observer.observe(element);
    });

    return () => observer.disconnect();
  }, [products, loading, selectedCategory, searchText]);

  useEffect(() => {
    if (coverImages.length <= 1) return;

    const interval = setInterval(() => {
      setSlideIndex((current) => (current + 1) % coverImages.length);
    }, 3000);

    return () => clearInterval(interval);
  }, [coverImages]);

  function getProductImages(product: Product): string[] {
    const images = (product.image_urls || []).filter(
      (url) => typeof url === "string" && url.trim() !== ""
    );
    if (images.length > 0) return images;
    return product.image_url ? [product.image_url] : [];
  }

  const formatPrice = (price: number) =>
    `৳${Number(price).toLocaleString("en-BD")}`;

  const getCategoryName = (categoryId: string | null) =>
    categories.find((category) => category.id === categoryId)?.name || "Fashion";

  const normalizedSearch = searchText.trim().toLowerCase();

  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(normalizedSearch)
  );

  const filteredProducts = products.filter((product) => {
    const categoryName = getCategoryName(product.category_id);
    const matchesCategory =
      selectedCategory === "all" || product.category_id === selectedCategory;

    const matchesSearch =
      !normalizedSearch ||
      product.name.toLowerCase().includes(normalizedSearch) ||
      categoryName.toLowerCase().includes(normalizedSearch);

    return matchesCategory && matchesSearch;
  });

  const recentProducts = recentlyViewed
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => Boolean(product));

  const whatsappNumber = storePhone.replace(/\D/g, "").replace(/^0/, "880");

  const whatsappLink = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        `Hello ${storeName}, I want to know more about your products.`
      )}`
    : "";

  const phoneLink = storePhone
    ? `tel:${storePhone.replace(/[^\d+]/g, "")}`
    : "";

  function addToOrderList(product: Product, variant: ProductVariant) {
    try {
      const saved = localStorage.getItem("fashion_order_list");
      const items: OrderItem[] = saved ? JSON.parse(saved) : [];

      const existingIndex = items.findIndex((item) => item.variantId === variant.id);

      const discount = Math.min(100, Math.max(0, Number(product.discount_percent) || 0));
      const finalPrice = Number(product.price) * (1 - discount / 100);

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
          price: Math.round(finalPrice * 100) / 100,
          image: getProductImages(product)[0] || null,
          size: variant.size,
          color: variant.color,
          quantity: 1,
        });
      }

      localStorage.setItem("fashion_order_list", JSON.stringify(items));
      setOrderCount(items.reduce((sum, item) => sum + item.quantity, 0));
      setAddedMessage(`${product.name} Order List-এ যোগ হয়েছে!`);
      setTimeout(() => setAddedMessage(""), 2500);
    } catch {
      setAddedMessage("পণ্য যোগ করা যায়নি। আবার চেষ্টা করো।");
    }
  }

  function toggleWishlist(productId: string) {
    setWishlistProducts((previous) => {
      const alreadySaved = previous.includes(productId);
      const updated = alreadySaved
        ? previous.filter((id) => id !== productId)
        : [...previous, productId];

      localStorage.setItem(WISHLIST_KEY, JSON.stringify(updated));
      setAddedMessage(alreadySaved ? "Wishlist থেকে পণ্য সরানো হয়েছে।" : "❤️ Wishlist-এ পণ্য যোগ হয়েছে!");
      setTimeout(() => setAddedMessage(""), 2500);
      return updated;
    });
  }

  async function toggleLove(productId: string) {
    if (!visitorId) return;

    if (likedProducts.includes(productId)) {
      setAddedMessage("তুমি ইতিমধ্যে এই পণ্যটি Love দিয়েছ।");
      setTimeout(() => setAddedMessage(""), 2500);
      return;
    }

    const { data, error } = await supabase.rpc("add_product_love", {
      p_product_id: productId,
      p_visitor_id: visitorId,
    });

    if (error) {
      console.error(error);
      setAddedMessage("Love যোগ করা যায়নি। আবার চেষ্টা করো।");
      setTimeout(() => setAddedMessage(""), 2500);
      return;
    }

    if (data === true) {
      setLikeCounts((previous) => ({
        ...previous,
        [productId]: (previous[productId] || 0) + 1,
      }));

      const updated = [...likedProducts, productId];
      setLikedProducts(updated);
      localStorage.setItem("smb_shops_liked_products", JSON.stringify(updated));
      setAddedMessage("❤️ Love Added!");
    } else {
      setAddedMessage("তুমি ইতিমধ্যে এই পণ্যটি Love দিয়েছ।");
    }

    setTimeout(() => setAddedMessage(""), 2500);
  }

  function openImageViewer(productId: string, imageIndex: number) {
    setViewerProductId(productId);
    setViewerImageIndex(imageIndex);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function closeImageViewer() {
    setViewerProductId(null);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setDragging(false);
    dragStart.current = null;
  }

  function changeViewerImage(index: number) {
    setViewerImageIndex(index);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function changeZoom(amount: number) {
    setZoom((current) => {
      const next = Math.min(4, Math.max(1, current + amount));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  }

  const modalProduct = products.find((product) => product.id === viewerProductId);
  const modalImages = modalProduct ? getProductImages(modalProduct) : [];
  const modalImage = modalImages[viewerImageIndex];

  return (
    <main className="min-h-screen bg-[#f8f3eb] text-[#49382c]">
      <style jsx global>{`
        .recently-viewed-card {
          opacity: 0;
          transform: translateY(18px) scale(0.97);
          transition: opacity 0.6s ease, transform 0.6s ease;
        }

        .recently-viewed-card.product-is-visible {
          opacity: 1;
          transform: translateY(0) scale(1);
        }

        .product-main-image {
          transition: transform 0.6s ease;
        }

        .product-is-visible .product-main-image {
          transform: scale(1.045);
        }

        .order-now-button {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          border-radius: 9px;
          background: #49382c;
          box-shadow: 0 4px 0 #281d16, 0 6px 12px rgba(0, 0, 0, 0.2);
          transition: transform 0.2s ease, box-shadow 0.2s ease;
        }

        .order-now-button::before {
          content: "";
          position: absolute;
          inset: -3px;
          z-index: -1;
          background: conic-gradient(
            from 0deg,
            #ff0080,
            #ffcc00,
            #00e5ff,
            #7c3aed,
            #ff0080
          );
          animation: orderBorderRotate 2s linear infinite;
        }

        .order-now-button::after {
          content: "";
          position: absolute;
          inset: 2px;
          z-index: -1;
          border-radius: 7px;
          background: #49382c;
        }

        .order-now-button:hover {
          transform: translateY(-3px);
          box-shadow: 0 7px 0 #281d16, 0 10px 18px rgba(0, 0, 0, 0.25);
        }

        .order-now-button:active {
          transform: translateY(2px);
          box-shadow: 0 2px 0 #281d16;
        }

        @keyframes orderBorderRotate {
          to {
            transform: rotate(360deg);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .order-now-button::before {
            animation: none;
          }
          .recently-viewed-card,
          .product-main-image {
            transition: none;
          }
        }
      `}</style>

      {/* Image Viewer */}
      {viewerProductId && modalProduct && modalImage && (
        <div
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black/95 p-3 sm:p-6"
          onClick={closeImageViewer}
        >
          <div
            className="flex w-full max-w-5xl items-center justify-between gap-3 py-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h2 className="text-lg font-bold sm:text-xl">{modalProduct.name}</h2>
              <p className="text-sm text-gray-300">
                Image {viewerImageIndex + 1} of {modalImages.length}
              </p>
            </div>
            <button
              onClick={closeImageViewer}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-2xl"
            >
              ×
            </button>
          </div>

          <div
            className="relative flex h-[65vh] w-full max-w-5xl items-center justify-center overflow-hidden rounded-lg bg-black"
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => {
              e.preventDefault();
              changeZoom(e.deltaY < 0 ? 0.2 : -0.2);
            }}
            onPointerDown={(e) => {
              if (zoom <= 1) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
              setDragging(true);
            }}
            onPointerMove={(e) => {
              if (!dragStart.current || zoom <= 1) return;
              setPan({
                x: e.clientX - dragStart.current.x,
                y: e.clientY - dragStart.current.y,
              });
            }}
            onPointerUp={() => {
              dragStart.current = null;
              setDragging(false);
            }}
            onPointerCancel={() => {
              dragStart.current = null;
              setDragging(false);
            }}
          >
            <img
              src={modalImage}
              alt={modalProduct.name}
              draggable={false}
              className={`max-h-full max-w-full select-none object-contain ${
                dragging ? "cursor-grabbing" : zoom > 1 ? "cursor-grab" : "cursor-zoom-in"
              }`}
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transition: dragging ? "none" : "transform 0.2s ease",
                touchAction: "none",
              }}
              onDoubleClick={() => {
                if (zoom > 1) {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                } else {
                  setZoom(2);
                }
              }}
            />

            {modalImages.length > 1 && (
              <>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    changeViewerImage((viewerImageIndex - 1 + modalImages.length) % modalImages.length);
                  }}
                  className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/20 px-4 py-3 text-2xl text-white"
                >
                  ‹
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    changeViewerImage((viewerImageIndex + 1) % modalImages.length);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/20 px-4 py-3 text-2xl text-white"
                >
                  ›
                </button>
              </>
            )}
          </div>

          <div className="my-4 flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => changeZoom(-0.25)}
              disabled={zoom <= 1}
              className="h-10 w-10 rounded-full bg-white/20 text-2xl text-white disabled:opacity-40"
            >
              −
            </button>
            <span className="min-w-16 text-center text-sm font-semibold text-white">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => changeZoom(0.25)}
              disabled={zoom >= 4}
              className="h-10 w-10 rounded-full bg-white/20 text-2xl text-white disabled:opacity-40"
            >
              +
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="rounded-full bg-white/20 px-4 py-2 text-sm text-white"
            >
              Reset
            </button>
          </div>

          {modalImages.length > 1 && (
            <div className="flex max-w-full gap-3 overflow-x-auto pb-2" onClick={(e) => e.stopPropagation()}>
              {modalImages.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  onClick={() => changeViewerImage(index)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${
                    viewerImageIndex === index ? "border-white" : "border-white/30"
                  }`}
                >
                  <img src={image} alt={`Product image ${index + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Welcome Bar */}
      <div className="bg-[#49382c] px-4 py-2.5 text-center text-xs text-white sm:text-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-3 sm:justify-between">
          <span>Welcome to SMB Shops | New Collection</span>
          <a href="/track-order" className="font-bold text-[#f1c9a5] hover:underline">
            📦 Order Tracking
          </a>
        </div>
      </div>

      {/* Header */}
      <header className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-6">
        <a href="/" className="text-xl font-extrabold tracking-wide uppercase sm:text-2xl">
          SMB <span className="text-[#a77b55]">Shops</span>
        </a>

        <nav className="flex flex-wrap items-center gap-3 text-xs font-semibold sm:gap-4 sm:text-sm">
          <a href="/">Home</a>
          <a href="#products">Shop</a>
          <a href="/wishlist" className="font-bold text-pink-600">
            ♡ Wishlist ({wishlistProducts.length})
          </a>
          <a href="#categories">Categories</a>
          <a href="#about">About Us</a>
          <a href="#footer">Contact</a>
        </nav>
      </header>

      {/* Order List */}
      <a
        href="/order-list"
        className="fixed right-3 top-20 z-40 flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-2 text-xs font-bold text-white shadow-lg hover:bg-red-700 sm:right-5 sm:top-24"
      >
        <span className="text-lg">🛒</span>
        <span>Order List</span>
        <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-1.5 text-xs text-red-600">
          {orderCount}
        </span>
      </a>

      {/* Search and Contact */}
      <section className="mx-auto flex max-w-7xl flex-col gap-2 px-3 pb-3 sm:flex-row sm:px-6">
        <div className="flex min-w-0 flex-1 items-center rounded-lg border border-[#d8c7b5] bg-white px-3 shadow-sm">
          <span className="mr-2 text-lg">🔍</span>
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search products or categories..."
            className="w-full min-w-0 bg-transparent py-2.5 text-sm outline-none"
          />
          {searchText && (
            <button onClick={() => setSearchText("")} className="ml-2 text-gray-500">
              ×
            </button>
          )}
        </div>
        <a
          href={phoneLink || "#footer"}
          className="flex items-center justify-center gap-2 rounded-lg bg-[#49382c] px-4 py-2.5 text-sm font-bold text-white"
        >
          ☎ Contact: {storePhone}
        </a>
      </section>

      {addedMessage && (
        <div className="mx-auto max-w-7xl px-3 sm:px-6">
          <p className="rounded-lg bg-green-100 p-2 text-center text-sm font-semibold text-green-800">
            {addedMessage}
          </p>
        </div>
      )}

      {/* Cover Slider */}
      <section className="mx-auto max-w-7xl px-3 py-3 sm:px-6">
        {coverImages.length > 0 ? (
          <div className="relative h-52 overflow-hidden rounded-xl bg-[#e8d8c5] shadow-md sm:h-[380px]">
            {coverImages.map((image, index) => (
              <img
                key={`${image}-${index}`}
                src={image}
                alt={`SMB Shops Cover ${index + 1}`}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                  index === slideIndex ? "opacity-100" : "opacity-0"
                }`}
              />
            ))}
            <div className="absolute inset-0 flex items-center bg-black/25 px-5 sm:px-12">
              <div className="max-w-xl text-white">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] sm:text-sm">
                  Welcome to SMB Shops
                </p>
                <h1 className="text-2xl font-extrabold sm:text-5xl">New Collection</h1>
                <a href="#products" className="mt-4 inline-block rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-[#49382c]">
                  SHOP NOW →
                </a>
              </div>
            </div>
            {coverImages.length > 1 && (
              <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2">
                {coverImages.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setSlideIndex(index)}
                    className={`h-2 rounded-full ${
                      index === slideIndex ? "w-7 bg-white" : "w-2 bg-white/60"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex min-h-56 items-center justify-center rounded-xl bg-[#e8d8c5] p-6 text-center sm:min-h-80">
            <div>
              <p className="text-5xl">👗</p>
              <h1 className="mt-3 text-2xl font-extrabold sm:text-4xl">Welcome to SMB Shops</h1>
              <p className="mt-2 text-sm text-[#796858]">New Collection • Style • Comfort • Quality</p>
              <a href="#products" className="mt-4 inline-block rounded-lg bg-[#49382c] px-6 py-2.5 text-sm font-bold text-white">
                SHOP NOW →
              </a>
            </div>
          </div>
        )}
      </section>

      {/* About Us */}
      {aboutText && (
        <section id="about" className="mx-auto max-w-7xl px-3 py-5 sm:px-6">
          <div className="rounded-xl border border-[#eadbc9] bg-white p-4 shadow-sm sm:p-6">
            <h2 className="mb-2 text-center text-xl font-extrabold sm:text-2xl">
              About <span className="text-[#a77b55]">SMB Shops</span>
            </h2>
            <p className="mx-auto max-w-3xl whitespace-pre-line text-center text-sm leading-6 text-[#796858]">
              {aboutText}
            </p>
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentProducts.length > 0 && (
        <section className="mx-auto max-w-7xl px-3 py-4 sm:px-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold sm:text-xl">Recently Viewed</h2>
              <p className="text-xs text-[#796858]">আপনি সম্প্রতি যেসব পণ্য দেখেছেন</p>
            </div>
            <span className="text-xs font-semibold text-[#a77b55]">
              {recentProducts.length} Products
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2">
            {recentProducts.map((product) => {
              const image = getProductImages(product)[0];
              return (
                <a
                  key={product.id}
                  href="#products"
                  className="flex w-32 shrink-0 items-center gap-2 rounded-lg border border-[#eadbc9] bg-white p-2 shadow-sm sm:w-40"
                >
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded bg-[#f3eee7]">
                    {image ? (
                      <img src={image} alt={product.name} className="h-full w-full object-contain" />
                    ) : (
                      <span className="flex h-full items-center justify-center">👕</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-[11px] font-bold">{product.name}</p>
                    <p className="mt-1 text-xs font-extrabold text-[#a77b55]">
                      {formatPrice(Number(product.price) * (1 - Math.min(100, Math.max(0, Number(product.discount_percent) || 0)) / 100))}
                    </p>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* Category Filter */}
      <section id="categories" className="mx-auto max-w-7xl px-3 py-4 sm:px-6">
        <h2 className="mb-3 text-center text-xl font-bold">Shop By Category</h2>
        <div className="flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${
              selectedCategory === "all" ? "bg-[#49382c] text-white" : "border border-[#d8c7b5] bg-white"
            }`}
          >
            All Products
          </button>
          {filteredCategories.map((category) => (
            <button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${
                selectedCategory === category.id ? "bg-[#49382c] text-white" : "border border-[#d8c7b5] bg-white"
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </section>

      {/* Products */}
      <section id="products" className="mx-auto max-w-7xl px-3 py-4 sm:px-6">
        <h2 className="mb-1 text-center text-2xl font-bold">Featured Products</h2>
        <p className="mb-4 text-center text-xs text-[#796858]">
          Explore our latest collection
        </p>

        {loading ? (
          <p className="py-10 text-center text-sm">Products loading...</p>
        ) : error ? (
          <p className="py-10 text-center text-sm text-red-600">{error}</p>
        ) : filteredProducts.length === 0 ? (
          <p className="py-10 text-center text-sm">কোনো পণ্য পাওয়া যায়নি।</p>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
            {filteredProducts.map((product) => {
              const productImages = getProductImages(product);
              const activeImageIndex = Math.min(
                selectedImageIndexes[product.id] ?? 0,
                Math.max(productImages.length - 1, 0)
              );
              const displayedImageIndex = Math.min(
                hoveredImageIndexes[product.id] ?? activeImageIndex,
                Math.max(productImages.length - 1, 0)
              );

              const productVariants = variants.filter((variant) => variant.product_id === product.id);
              const availableVariants = productVariants.filter((variant) => variant.stock > 0);
              const sizes = [...new Set(availableVariants.map((variant) => variant.size))];
              const selectedSize = selectedSizes[product.id] || sizes[0] || "";

              const colors = [
                ...new Set(
                  availableVariants
                    .filter((variant) => variant.size === selectedSize)
                    .map((variant) => variant.color)
                ),
              ];

              const selectedColor =
                selectedColors[product.id] && colors.includes(selectedColors[product.id])
                  ? selectedColors[product.id]
                  : colors[0] || "";

              const selectedVariant = availableVariants.find(
                (variant) => variant.size === selectedSize && variant.color === selectedColor
              );

              const discount = Math.min(100, Math.max(0, Number(product.discount_percent) || 0));
              const discountedPrice = Number(product.price) * (1 - discount / 100);

              const isLiked = likedProducts.includes(product.id);
              const isWishlisted = wishlistProducts.includes(product.id);

              return (
                <div
                  key={product.id}
                  data-product-id={product.id}
                  className="recently-viewed-card min-w-0 overflow-hidden rounded-lg border border-[#eadbc9] bg-white shadow-sm transition hover:shadow-md"
                >
                  {/* Product Image - 4:5 fashion card with hover gallery preview */}
                  <div
                    className="group relative aspect-[4/5] w-full overflow-hidden bg-[#f3eee7]"
                    onMouseEnter={() => {
                      if (productImages.length > 1) {
                        setHoveredImageIndexes((prev) => ({
                          ...prev,
                          [product.id]: (activeImageIndex + 1) % productImages.length,
                        }));
                      }
                    }}
                    onMouseLeave={() => {
                      setHoveredImageIndexes((prev) => {
                        const next = { ...prev };
                        delete next[product.id];
                        return next;
                      });
                    }}
                  >
                    {productImages.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => openImageViewer(product.id, displayedImageIndex)}
                        className="h-full w-full cursor-zoom-in"
                        aria-label={`${product.name} ছবিটি বড় করে দেখুন`}
                      >
                        <img
                          src={productImages[displayedImageIndex]}
                          alt={product.name}
                          loading="lazy"
                          className="product-main-image h-full w-full object-contain p-2 transition duration-500 group-hover:scale-[1.04]"
                        />
                      </button>
                    ) : (
                      <span className="flex h-full items-center justify-center text-5xl">👕</span>
                    )}

                    {discount > 0 && (
                      <span className="absolute left-2 top-2 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-extrabold text-white shadow sm:text-xs">
                        {discount}% OFF
                      </span>
                    )}

                    {productImages.length > 1 && (
                      <>
                        <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2.5 py-1 text-[9px] font-semibold text-white">
                          {displayedImageIndex + 1}/{productImages.length}
                        </span>
                        <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-white/85 px-2 py-1 text-[9px] font-semibold text-[#49382c] opacity-0 shadow transition group-hover:opacity-100">
                          Hover to preview • Click to zoom
                        </span>
                      </>
                    )}
                  </div>

                  {/* Thumbnail Gallery */}
                  {productImages.length > 1 && (
                    <div className="flex gap-1 overflow-x-auto border-b border-[#eee3d7] bg-[#faf7f2] px-2 py-1">
                      {productImages.map((image, index) => (
                        <button
                          key={`${image}-${index}`}
                          onClick={() =>
                            setSelectedImageIndexes((prev) => ({
                              ...prev,
                              [product.id]: index,
                            }))
                          }
                          onMouseEnter={() =>
                            setHoveredImageIndexes((prev) => ({ ...prev, [product.id]: index }))
                          }
                          onMouseLeave={() =>
                            setHoveredImageIndexes((prev) => {
                              const next = { ...prev };
                              delete next[product.id];
                              return next;
                            })
                          }
                          className={`h-8 w-8 shrink-0 overflow-hidden rounded border ${
                            displayedImageIndex === index ? "border-[#a77b55]" : "border-transparent opacity-70"
                          }`}
                        >
                          <img src={image} alt={`${product.name} ${index + 1}`} className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Love and Wishlist */}
                  <div className="flex items-center justify-between border-b border-[#eee3d7] bg-white px-2 py-1">
                    <button
                      onClick={() => toggleWishlist(product.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isWishlisted ? "bg-pink-50 text-pink-600" : "bg-gray-50 text-gray-600"
                      }`}
                    >
                      <span className="text-base">{isWishlisted ? "❤️" : "♡"}</span>
                      <span>{isWishlisted ? "Saved" : "Wishlist"}</span>
                    </button>

                    <button
                      onClick={() => toggleLove(product.id)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isLiked ? "bg-red-50 text-red-600" : "bg-gray-50 text-gray-600"
                      }`}
                    >
                      <span className="text-base">{isLiked ? "❤️" : "♡"}</span>
                      <span>{likeCounts[product.id] || 0}</span>
                    </button>
                  </div>

                  {/* Compact Product Details */}
                  <div className="p-2">
                    <p className="truncate text-[10px] text-[#a77b55]">
                      {getCategoryName(product.category_id)}
                    </p>

                    <h3 className="mt-0.5 line-clamp-2 min-h-8 text-xs font-bold leading-tight sm:text-sm">
                      {product.name}
                    </h3>

                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <span className="text-sm font-extrabold text-[#a77b55] sm:text-base">
                        {formatPrice(discountedPrice)}
                      </span>
                      {discount > 0 && (
                        <span className="text-[10px] text-gray-500 line-through">
                          {formatPrice(Number(product.price))}
                        </span>
                      )}
                    </div>

                    {availableVariants.length > 0 ? (
                      <>
                        <div className="mt-1.5 grid grid-cols-2 gap-1">
                          <div className="min-w-0">
                            <label className="mb-0.5 block text-[10px] font-bold">Size</label>
                            <select
                              value={selectedSize}
                              onChange={(e) => {
                                const newSize = e.target.value;
                                setSelectedSizes((prev) => ({ ...prev, [product.id]: newSize }));
                                const firstColor = availableVariants.find((v) => v.size === newSize)?.color || "";
                                setSelectedColors((prev) => ({ ...prev, [product.id]: firstColor }));
                              }}
                              className="w-full min-w-0 rounded border border-[#d8c7b5] bg-white p-1 text-[10px] sm:text-xs"
                            >
                              {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
                            </select>
                          </div>

                          <div className="min-w-0">
                            <label className="mb-0.5 block text-[10px] font-bold">Color</label>
                            <select
                              value={selectedColor}
                              onChange={(e) => setSelectedColors((prev) => ({ ...prev, [product.id]: e.target.value }))}
                              className="w-full min-w-0 rounded border border-[#d8c7b5] bg-white p-1 text-[10px] sm:text-xs"
                            >
                              {colors.map((color) => <option key={color} value={color}>{color}</option>)}
                            </select>
                          </div>
                        </div>

                        <p className="mt-1 text-[10px] font-semibold text-green-700">
                          Stock: {selectedVariant?.stock ?? 0}
                        </p>

                        {selectedVariant && (
                          <>
                            <button
                              onClick={() => addToOrderList(product, selectedVariant)}
                              className="mt-1.5 w-full rounded bg-[#a77b55] py-1.5 text-[11px] font-bold text-white hover:bg-[#86603f] sm:text-xs"
                            >
                              + Add Order
                            </button>

                            <a
                              href={`/checkout?product=${encodeURIComponent(product.id)}&variant=${encodeURIComponent(selectedVariant.id)}`}
                              className="order-now-button mt-2 block w-full py-2 text-center text-[11px] font-extrabold text-white sm:text-xs"
                            >
                              Order Now ↓
                            </a>
                          </>
                        )}
                      </>
                    ) : (
                      <div className="mt-2">
                        <p className="text-[10px] text-red-600">বর্তমানে স্টক নেই।</p>
                        <button
                          disabled
                          className="mt-2 w-full cursor-not-allowed rounded bg-gray-400 py-1.5 text-[11px] font-semibold text-white"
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

      {/* Footer */}
      <footer id="footer" className="bg-[#49382c] px-4 py-7 text-center text-white">
        <h2 className="text-xl font-bold uppercase">SMB Shops</h2>
        <p className="mt-2 text-xs text-[#e8d8c5]">Your Style, Your Choice.</p>

        <div className="mx-auto mt-4 max-w-xl space-y-1.5 text-xs text-[#e8d8c5]">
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
          {storeAddress && <p>Address: {storeAddress}</p>}
        </div>

        <p className="mt-4 text-[10px] text-[#d1bda8]">
          © 2026 SMB Shops. All rights reserved.
        </p>
      </footer>

      {/* Floating Contact Icons */}
      <div className="fixed bottom-4 right-3 z-50 flex flex-col items-center gap-2 sm:right-5">
        <a
          href="https://www.facebook.com/share/1KhkjWiMhP/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Messenger"
          title="Message us"
          className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#1877F2] text-white shadow-lg transition hover:scale-110"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.15 2 11.27c0 2.92 1.46 5.52 3.74 7.2V22l3.42-1.88c.9.25 1.85.39 2.84.39 5.52 0 10-4.15 10-9.24S17.52 2 12 2zm1 12.42-2.55-2.72-4.97 2.72 5.46-5.8 2.61 2.72 4.91-2.72-5.46 5.8z" />
          </svg>
        </a>

        {whatsappLink && (
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            title="WhatsApp"
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#25D366] text-white shadow-lg transition hover:scale-110"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <path d="M20.52 3.48A11.86 11.86 0 0012.07 0C5.5 0 .16 5.34.16 11.91c0 2.1.55 4.16 1.6 5.97L.05 24l6.27-1.64a11.9 11.9 0 005.75 1.47h.01c6.56 0 11.9-5.34 11.9-11.91 0-3.18-1.24-6.17-3.46-8.44zM12.08 21.8a9.9 9.9 0 01-5.04-1.38l-.36-.21-3.72.98.99-3.63-.24-.37a9.85 9.85 0 01-1.52-5.28c0-5.46 4.45-9.9 9.91-9.9 2.65 0 5.13 1.03 7 2.9a9.84 9.84 0 012.9 7c0 5.46-4.45 9.89-9.92 9.89zm5.44-7.4c-.3-.15-1.77-.88-2.04-.98-.27-.1-.47-.15-.67.15-.2.3-.77.98-.94 1.18-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.77-1.67-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.22 3.08c.2.2 2.1 3.2 5.09 4.48.71.31 1.26.49 1.69.63.71.22 1.36.19 1.87.11.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.08-.13-.27-.2-.57-.35z" />
            </svg>
          </a>
        )}

        {phoneLink && (
          <a
            href={phoneLink}
            aria-label="Call us"
            title="Call us"
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#16A34A] text-white shadow-lg transition hover:scale-110"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.56 3.58.56a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.19 2.46.56 3.58a1 1 0 01-.25 1.01l-2.19 2.2z" />
            </svg>
          </a>
        )}

        <a
          href="/track-order"
          aria-label="Track Your Order"
          title="Track Your Order"
          className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#a77b55] text-lg text-white shadow-lg transition hover:scale-110"
        >
          📦
        </a>
      </div>
    </main>
  );
}