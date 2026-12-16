"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function HomepageSettingsPage() {
  const supabase = createClient();

  const [aboutText, setAboutText] = useState("");
  const [contactPhone, setContactPhone] = useState("01873938871");
  const [coverImages, setCoverImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadSettings() {
      const { data, error } = await supabase
        .from("homepage_settings")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (error) {
        setMessage("Load failed: " + error.message);
      } else if (data) {
        setAboutText(data.about_text || "");
        setContactPhone(data.contact_phone || "01873938871");
        setCoverImages(data.cover_images || []);
      }

      setLoading(false);
    }

    loadSettings();
  }, []);

  async function uploadImages(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const files = Array.from(e.target.files || []);

    if (!files.length) return;

    if (coverImages.length + files.length > 5) {
      setMessage("Maximum 5 cover images allowed.");
      e.target.value = "";
      return;
    }

    setUploading(true);
    setMessage("");

    const uploadedUrls: string[] = [];

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setMessage("Please select image files only.");
        continue;
      }

      const extension = file.name.split(".").pop() || "jpg";
      const fileName = `homepage/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2)}.${extension}`;

      const { error } = await supabase.storage
        .from("product-images")
        .upload(fileName, file);

      if (error) {
        setMessage("Upload failed: " + error.message);
        continue;
      }

      const { data } = supabase.storage
        .from("product-images")
        .getPublicUrl(fileName);

      uploadedUrls.push(data.publicUrl);
    }

    setCoverImages((previous) => [...previous, ...uploadedUrls]);
    setUploading(false);
    e.target.value = "";
  }

  function removeImage(index: number) {
    setCoverImages((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const { error } = await supabase
      .from("homepage_settings")
      .update({
        about_text: aboutText,
        contact_phone: contactPhone,
        cover_images: coverImages,
        updated_at: new Date().toISOString(),
      })
      .eq("id", 1);

    if (error) {
      setMessage("Save failed: " + error.message);
    } else {
      setMessage("Homepage settings saved successfully!");
    }

    setSaving(false);
  }

  if (loading) {
    return (
      <p className="p-6 text-[#4b2e1e]">
        Loading homepage settings...
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-[#4b2e1e]">
          Homepage Settings
        </h1>
        <p className="mt-2 text-[#80634c]">
          Manage your homepage content, cover images and contact number.
        </p>
      </div>

      <form
        onSubmit={saveSettings}
        className="space-y-6 rounded-2xl border border-[#e5d1ba] bg-white p-6 shadow-sm"
      >
        <div>
          <label className="mb-2 block font-semibold text-[#4b2e1e]">
            About Us Text
          </label>

          <textarea
            value={aboutText}
            onChange={(e) => setAboutText(e.target.value)}
            rows={6}
            className="w-full rounded-lg border border-[#d8c1a5] p-3 text-[#3b2415] outline-none focus:border-[#8b5e3c]"
            placeholder="Write something about SMB Shops..."
          />
        </div>

        <div>
          <label className="mb-2 block font-semibold text-[#4b2e1e]">
            Contact Number
          </label>

          <input
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className="w-full rounded-lg border border-[#d8c1a5] p-3 text-[#3b2415] outline-none focus:border-[#8b5e3c]"
            placeholder="01873938871"
          />
        </div>

        <div>
          <label className="mb-2 block font-semibold text-[#4b2e1e]">
            Homepage Cover Images
          </label>

          <p className="mb-3 text-sm text-[#80634c]">
            Upload maximum 5 images. These images will be used in the homepage slider.
          </p>

          <input
            type="file"
            accept="image/*"
            multiple
            onChange={uploadImages}
            disabled={uploading || coverImages.length >= 5}
            className="w-full rounded-lg border border-[#d8c1a5] p-3 text-sm"
          />

          {uploading && (
            <p className="mt-2 text-sm text-[#8b5e3c]">
              Uploading images...
            </p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {coverImages.map((url, index) => (
              <div
                key={`${url}-${index}`}
                className="overflow-hidden rounded-xl border border-[#e5d1ba]"
              >
                <img
                  src={url}
                  alt={`Cover ${index + 1}`}
                  className="h-32 w-full object-cover"
                />

                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  className="w-full bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <p className="mt-2 text-xs text-[#80634c]">
            Uploaded: {coverImages.length}/5
          </p>
        </div>

        <button
          type="submit"
          disabled={saving || uploading}
          className="w-full rounded-lg bg-[#8b5e3c] px-5 py-3 font-bold text-white transition hover:bg-[#70482d] disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Homepage Settings"}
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