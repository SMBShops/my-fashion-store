"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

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

export default function OrderListPage() {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("fashion_order_list");
      if (saved) {
        setItems(JSON.parse(saved));
      }
    } catch {
      setItems([]);
    }
    setLoaded(true);
  }, []);

  const saveItems = (updated: OrderItem[]) => {
    setItems(updated);
    localStorage.setItem("fashion_order_list", JSON.stringify(updated));
    window.dispatchEvent(new Event("orderListUpdated"));
  };

  const increaseQuantity = (variantId: string) => {
    const updated = items.map((item) =>
      item.variantId === variantId
        ? { ...item, quantity: item.quantity + 1 }
        : item
    );
    saveItems(updated);
  };

  const decreaseQuantity = (variantId: string) => {
    const updated = items
      .map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: item.quantity - 1 }
          : item
      )
      .filter((item) => item.quantity > 0);

    saveItems(updated);
  };

  const removeItem = (variantId: string) => {
    if (!confirm("Are you sure you want to remove this product?")) return;

    saveItems(items.filter((item) => item.variantId !== variantId));
  };

  const totalAmount = items.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  );

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#faf6f0]">
        Loading Order List...
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf6f0] px-4 py-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-8">
          <h1 className="text-3xl font-bold text-[#65452f]">
            My Order List
          </h1>

          <Link
            href="/"
            className="bg-[#ead8c5] text-[#65452f] px-5 py-2 rounded-lg font-semibold hover:bg-[#dfc5aa]"
          >
            Continue Shopping
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-sm p-10 text-center">
            <h2 className="text-2xl font-bold text-[#65452f] mb-3">
              Your Order List is Empty
            </h2>
            <p className="text-gray-600 mb-6">
              Please add some products before placing an order.
            </p>
            <Link
              href="/"
              className="inline-block bg-[#8b6043] text-white px-7 py-3 rounded-lg font-semibold hover:bg-[#70492f]"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.variantId}
                  className="bg-white rounded-xl shadow-sm p-4 flex flex-col sm:flex-row gap-4"
                >
                  <div className="w-full sm:w-28 h-28 bg-[#f5eee7] rounded-lg overflow-hidden flex-shrink-0">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-400">
                        No Image
                      </div>
                    )}
                  </div>

                  <div className="flex-1">
                    <h2 className="text-lg font-bold text-[#65452f]">
                      {item.name}
                    </h2>

                    <p className="text-sm text-gray-600 mt-1">
                      Size: {item.size} | Color: {item.color}
                    </p>

                    <p className="text-[#8b6043] font-bold mt-2">
                      ৳{Number(item.price).toLocaleString("en-BD")}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 mt-4">
                      <div className="flex items-center border border-[#d9c5b2] rounded-lg overflow-hidden">
                        <button
                          onClick={() => decreaseQuantity(item.variantId)}
                          className="px-4 py-2 bg-[#f5eee7] text-[#65452f] font-bold"
                        >
                          −
                        </button>

                        <span className="px-4 font-semibold text-gray-800">
                          {item.quantity}
                        </span>

                        <button
                          onClick={() => increaseQuantity(item.variantId)}
                          className="px-4 py-2 bg-[#f5eee7] text-[#65452f] font-bold"
                        >
                          +
                        </button>
                      </div>

                      <button
                        onClick={() => removeItem(item.variantId)}
                        className="px-4 py-2 bg-red-100 text-red-700 rounded-lg font-semibold hover:bg-red-200"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-sm text-gray-500">Subtotal</p>
                    <p className="text-lg font-bold text-[#65452f]">
                      ৳{(Number(item.price) * item.quantity).toLocaleString("en-BD")}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 mt-6">
              <div className="flex justify-between items-center mb-5">
                <span className="text-lg font-semibold text-gray-700">
                  Total Amount
                </span>

                <span className="text-2xl font-bold text-[#8b6043]">
                  ৳{totalAmount.toLocaleString("en-BD")}
                </span>
              </div>

              <Link
                href="/checkout"
                className="block w-full text-center bg-[#8b6043] text-white py-4 rounded-xl font-bold text-lg hover:bg-[#70492f] transition"
              >
                Place Order →
              </Link>

              <p className="text-center text-sm text-gray-500 mt-3">
                Review your products before placing your order.
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}