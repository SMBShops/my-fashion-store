"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_active: boolean;
};

export default function CategoriesPage() {
  const supabase = createClient();

  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function loadCategories() {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
      return;
    }

    setCategories(data || []);
  }

  useEffect(() => {
    loadCategories();
  }, []);

  function resetForm() {
    setName("");
    setSlug("");
    setDescription("");
    setImageUrl("");
    setIsActive(true);
    setEditingId(null);
  }

  async function saveCategory(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const categoryData = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim() || null,
      image_url: imageUrl.trim() || null,
      is_active: isActive,
    };

    const { error } = editingId
      ? await supabase
          .from("categories")
          .update(categoryData)
          .eq("id", editingId)
      : await supabase.from("categories").insert(categoryData);

    setLoading(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage(editingId ? "Category updated!" : "Category added!");
    resetForm();
    await loadCategories();
  }

  function editCategory(category: Category) {
    setEditingId(category.id);
    setName(category.name);
    setSlug(category.slug);
    setDescription(category.description || "");
    setImageUrl(category.image_url || "");
    setIsActive(category.is_active);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function deleteCategory(id: string) {
    if (!confirm("Are you sure you want to delete this category?")) return;

    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Category deleted!");
    await loadCategories();
  }

  return (
    <main className="min-h-screen bg-[#f8f1e8] p-4 md:p-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-6 text-3xl font-bold text-[#654321]">
          Category Management
        </h1>

        <form
          onSubmit={saveCategory}
          className="mb-8 space-y-4 rounded-xl bg-white p-6 shadow"
        >
          <h2 className="text-xl font-semibold text-[#654321]">
            {editingId ? "Edit Category" : "Add New Category"}
          </h2>

          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category Name"
            className="w-full rounded-lg border p-3"
          />

          <input
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Category Slug (example: t-shirts)"
            className="w-full rounded-lg border p-3"
          />

          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description"
            className="w-full rounded-lg border p-3"
          />

          <input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Category Image URL (optional)"
            className="w-full rounded-lg border p-3"
          />

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Active Category
          </label>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-[#8b5e3c] px-6 py-3 text-white"
            >
              {loading
                ? "Saving..."
                : editingId
                  ? "Update Category"
                  : "Add Category"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border px-6 py-3"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {message && (
          <p className="mb-4 rounded-lg bg-white p-3 text-[#654321]">
            {message}
          </p>
        )}

        <div className="rounded-xl bg-white p-6 shadow">
          <h2 className="mb-4 text-xl font-semibold text-[#654321]">
            All Categories ({categories.length})
          </h2>

          {categories.length === 0 ? (
            <p>No categories found.</p>
          ) : (
            <div className="space-y-3">
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                >
                  <div>
                    <h3 className="font-semibold">{category.name}</h3>
                    <p className="text-sm text-gray-500">
                      Slug: {category.slug}
                    </p>
                    <p className="text-sm">
                      {category.is_active ? "Active" : "Inactive"}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => editCategory(category)}
                      className="rounded-lg bg-pink-100 px-4 py-2"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => deleteCategory(category.id)}
                      className="rounded-lg bg-red-100 px-4 py-2 text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}