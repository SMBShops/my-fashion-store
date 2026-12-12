"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function StoreSettingsPage() {
  const supabase = createClient();

  const [storeName, setStoreName] = useState("");
  const [storeEmail, setStoreEmail] = useState("");
  const [storePhone, setStorePhone] = useState("");
  const [storeAddress, setStoreAddress] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadSettings() {
      const { data, error } = await supabase
        .from("store_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (error) {
        setMessage("Settings load failed: " + error.message);
      } else if (data) {
        setStoreName(data.store_name || "");
        setStoreEmail(data.store_email || "");
        setStorePhone(data.store_phone || "");
        setStoreAddress(data.store_address || "");
      }

      setLoading(false);
    }

    loadSettings();
  }, []);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const { error } = await supabase
      .from("store_settings")
      .update({
        store_name: storeName,
        store_email: storeEmail,
        store_phone: storePhone,
        store_address: storeAddress,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      setMessage("Save failed: " + error.message);
    } else {
      setMessage("Settings saved successfully!");
    }

    setSaving(false);
  }

  if (loading) {
    return <p className="p-6 text-[#4b2e1e]">Loading settings...</p>;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-[#4b2e1e]">
          Store Settings
        </h1>
        <p className="mt-2 text-[#80634c]">
          Manage your store information.
        </p>
      </div>

      <form
        onSubmit={saveSettings}
        className="space-y-5 rounded-2xl border border-[#e5d1ba] bg-white p-6 shadow-sm"
      >
        <div>
          <label className="mb-2 block font-semibold text-[#4b2e1e]">
            Store Name
          </label>
          <input
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            required
            className="w-full rounded-lg border border-[#d8c1a5] p-3 text-[#3b2415] outline-none focus:border-[#8b5e3c]"
            placeholder="My Fashion Store"
          />
        </div>

        <div>
          <label className="mb-2 block font-semibold text-[#4b2e1e]">
            Store Email
          </label>
          <input
            type="email"
            value={storeEmail}
            onChange={(e) => setStoreEmail(e.target.value)}
            className="w-full rounded-lg border border-[#d8c1a5] p-3 text-[#3b2415] outline-none focus:border-[#8b5e3c]"
            placeholder="store@example.com"
          />
        </div>

        <div>
          <label className="mb-2 block font-semibold text-[#4b2e1e]">
            Store Phone
          </label>
          <input
            value={storePhone}
            onChange={(e) => setStorePhone(e.target.value)}
            className="w-full rounded-lg border border-[#d8c1a5] p-3 text-[#3b2415] outline-none focus:border-[#8b5e3c]"
            placeholder="01XXXXXXXXX"
          />
        </div>

        <div>
          <label className="mb-2 block font-semibold text-[#4b2e1e]">
            Store Address
          </label>
          <textarea
            value={storeAddress}
            onChange={(e) => setStoreAddress(e.target.value)}
            rows={4}
            className="w-full rounded-lg border border-[#d8c1a5] p-3 text-[#3b2415] outline-none focus:border-[#8b5e3c]"
            placeholder="Enter your store address"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-[#8b5e3c] px-5 py-3 font-bold text-white transition hover:bg-[#70482d] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>

        {message && (
          <p className="rounded-lg bg-[#f3e5d3] p-3 text-sm font-medium text-[#4b2e1e]">
            {message}
          </p>
        )}
      </form>
    </div>
  );
}