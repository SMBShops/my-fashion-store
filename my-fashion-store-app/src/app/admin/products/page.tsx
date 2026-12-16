"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Category = {
id: string;
name: string;
is_active: boolean;
};

type Product = {
id: string;
name: string;
price: number;
discount_percent: number;
stock: number;
description: string | null;
image_url: string | null;
image_urls: string[] | null;
is_active: boolean;
category_id: string | null;
};

type Variant = {
id?: string;
size: string;
color: string;
stock: string;
};

type SavedVariant = {
id: string;
product_id: string;
size: string;
color: string;
stock: number;
};

const emptyVariant: Variant = {
size: "",
color: "",
stock: "0",
};

export default function ProductsPage() {
const supabase = createClient();

const [products, setProducts] = useState<Product[]>([]);
const [categories, setCategories] = useState<Category[]>([]);
const [variants, setVariants] = useState<Variant[]>([
{ ...emptyVariant },
]);

const [name, setName] = useState("");
const [price, setPrice] = useState("");
const [discountPercent, setDiscountPercent] = useState("0");
const [description, setDescription] = useState("");
const [categoryId, setCategoryId] = useState("");

const [images, setImages] = useState<File[]>([]);
const [currentImages, setCurrentImages] = useState<string[]>([]);

const [isActive, setIsActive] = useState(true);
const [editingId, setEditingId] = useState<string | null>(null);
const [loading, setLoading] = useState(false);
const [message, setMessage] = useState("");

const numericPrice = Number(price) || 0;
const numericDiscount = Math.min(
100,
Math.max(0, Number(discountPercent) || 0)
);

const finalPrice =
numericPrice - (numericPrice * numericDiscount) / 100;

async function loadProducts() {
const { data, error } = await supabase
.from("products")
.select("*")
.order("created_at", { ascending: false });

if (error) {  
  setMessage(error.message);  
  return;  
}  

setProducts((data || []) as Product[]);

}

async function loadCategories() {
const { data, error } = await supabase
.from("categories")
.select("id, name, is_active")
.eq("is_active", true)
.order("name");

if (error) {  
  setMessage(error.message);  
  return;  
}  

setCategories(data || []);

}

useEffect(() => {
loadProducts();
loadCategories();
}, []);

function resetForm() {
setName("");
setPrice("");
setDiscountPercent("0");
setDescription("");
setCategoryId("");
setImages([]);
setCurrentImages([]);
setIsActive(true);
setVariants([{ ...emptyVariant }]);
setEditingId(null);
}

function addVariant() {
setVariants((old) => [...old, { ...emptyVariant }]);
}

function removeVariant(index: number) {
setVariants((old) => old.filter((_, i) => i !== index));
}

function updateVariant(
index: number,
field: keyof Variant,
value: string
) {
setVariants((old) =>
old.map((item, i) =>
i === index ? { ...item, [field]: value } : item
)
);
}

function selectImages(files: FileList | null) {
if (!files) return;

const selected = Array.from(files);  
const availableSlots = 5 - currentImages.length - images.length;  

if (availableSlots <= 0) {  
  setMessage("সর্বোচ্চ ৫টি ছবি রাখা যাবে।");  
  return;  
}  

const validFiles = selected.filter((file) =>  
  file.type.startsWith("image/")  
);  

const newFiles = validFiles.slice(0, availableSlots);  

setImages((old) => [...old, ...newFiles]);  

if (validFiles.length > availableSlots) {  
  setMessage("সর্বোচ্চ ৫টি ছবি রাখা যাবে। অতিরিক্ত ছবি নেওয়া হয়নি।");  
} else {  
  setMessage("");  
}

}

function removeNewImage(index: number) {
setImages((old) => old.filter((_, i) => i !== index));
}

function removeCurrentImage(index: number) {
setCurrentImages((old) => old.filter((_, i) => i !== index));
}

async function uploadImages(): Promise<string[] | null> {
const uploadedUrls: string[] = [];

for (const image of images) {  
  const safeName = image.name.replace(/[^a-zA-Z0-9._-]/g, "-");  
  const fileName = `products/${Date.now()}-${Math.random()  
    .toString(36)  
    .slice(2)}-${safeName}`;  

  const { error } = await supabase.storage  
    .from("product-images")  
    .upload(fileName, image);  

  if (error) {  
    setMessage("Image upload error: " + error.message);  
    return null;  
  }  

  const { data } = supabase.storage  
    .from("product-images")  
    .getPublicUrl(fileName);  

  uploadedUrls.push(data.publicUrl);  
}  

return [...currentImages, ...uploadedUrls];

}

async function saveProduct(e: React.FormEvent<HTMLFormElement>) {
e.preventDefault();
setLoading(true);
setMessage("");

const discount = Number(discountPercent);  

if (  
  !Number.isFinite(discount) ||  
  discount < 0 ||  
  discount > 100  
) {  
  setLoading(false);  
  setMessage("Discount অবশ্যই ০ থেকে ১০০ এর মধ্যে হতে হবে।");  
  return;  
}  

if (!Number.isFinite(Number(price)) || Number(price) <= 0) {  
  setLoading(false);  
  setMessage("সঠিক Product Price লিখো।");  
  return;  
}  

if (currentImages.length + images.length > 5) {  
  setLoading(false);  
  setMessage("সর্বোচ্চ ৫টি ছবি রাখা যাবে।");  
  return;  
}  

const validVariants = variants.filter(  
  (item) => item.size.trim() && item.color.trim()  
);  

if (validVariants.length === 0) {  
  setLoading(false);  
  setMessage("At least one Size and Color is required.");  
  return;  
}  

if (  
  validVariants.some(  
    (item) =>  
      !Number.isInteger(Number(item.stock)) ||  
      Number(item.stock) < 0  
  )  
) {  
  setLoading(false);  
  setMessage("Variant stock must be a valid number.");  
  return;  
}  

const imageUrls = await uploadImages();  

if (imageUrls === null) {  
  setLoading(false);  
  return;  
}  

const totalStock = validVariants.reduce(  
  (sum, item) => sum + Number(item.stock),  
  0  
);  

const productData = {  
  name: name.trim(),  
  slug:  
    name.trim().toLowerCase()  
      .replace(/[^\p{L}\p{N}]+/gu, "-")  
      .replace(/^-|-$/g, "") || `product-${Date.now()}`,  
  price: Number(price),  
  discount_percent: discount,  
  stock: totalStock,  
  description: description.trim() || null,  
  image_url: imageUrls[0] || null,  
  image_urls: imageUrls,  
  category_id: categoryId || null,  
  is_active: isActive,  
};  

let productId = editingId;  

if (editingId) {  
  const { error } = await supabase  
    .from("products")  
    .update(productData)  
    .eq("id", editingId);  

  if (error) {  
    setLoading(false);  
    setMessage(error.message);  
    return;  
  }  
} else {  
  const { data, error } = await supabase  
    .from("products")  
    .insert(productData)  
    .select("id")  
    .single();  

  if (error || !data) {  
    setLoading(false);  
    setMessage(error?.message || "Product could not be created.");  
    return;  
  }  

  productId = data.id;  
}  

if (!productId) {  
  setLoading(false);  
  setMessage("Product ID not found.");  
  return;  
}  

if (editingId) {  
  const { error } = await supabase  
    .from("product_variants")  
    .delete()  
    .eq("product_id", productId);  

  if (error) {  
    setLoading(false);  
    setMessage("Could not update variants: " + error.message);  
    return;  
  }  
}  

const variantData = validVariants.map((item) => ({  
  product_id: productId,  
  size: item.size.trim(),  
  color: item.color.trim(),  
  stock: Number(item.stock),  
}));  

const { error: variantError } = await supabase  
  .from("product_variants")  
  .insert(variantData);  

setLoading(false);  

if (variantError) {  
  setMessage(  
    "Product saved, but variant save failed: " + variantError.message  
  );  
  return;  
}  

setMessage(  
  editingId  
    ? "Product and variants updated successfully!"  
    : "Product and variants added successfully!"  
);  

resetForm();  
await loadProducts();

}

async function editProduct(product: Product) {
setLoading(true);
setMessage("");

const { data, error } = await supabase  
  .from("product_variants")  
  .select("id, product_id, size, color, stock")  
  .eq("product_id", product.id);  

if (error) {  
  setLoading(false);  
  setMessage(error.message);  
  return;  
}  

setEditingId(product.id);  
setName(product.name);  
setPrice(String(product.price));  
setDiscountPercent(String(product.discount_percent ?? 0));  
setDescription(product.description || "");  
setCategoryId(product.category_id || "");  

const savedImages =  
  product.image_urls && product.image_urls.length > 0  
    ? product.image_urls  
    : product.image_url  
      ? [product.image_url]  
      : [];  

setCurrentImages(savedImages);  
setImages([]);  
setIsActive(product.is_active);  

const savedVariants = (data || []) as SavedVariant[];  

setVariants(  
  savedVariants.length > 0  
    ? savedVariants.map((item) => ({  
        id: item.id,  
        size: item.size,  
        color: item.color,  
        stock: String(item.stock),  
      }))  
    : [{ ...emptyVariant }]  
);  

setLoading(false);  
window.scrollTo({ top: 0, behavior: "smooth" });

}

async function deleteProduct(id: string) {
if (!confirm("Are you sure you want to delete this product?")) {
return;
}

setLoading(true);  
setMessage("");  

const { error: variantError } = await supabase  
  .from("product_variants")  
  .delete()  
  .eq("product_id", id);  

if (variantError) {  
  setLoading(false);  
  setMessage(variantError.message);  
  return;  
}  

const { error } = await supabase  
  .from("products")  
  .delete()  
  .eq("id", id);  

setLoading(false);  

if (error) {  
  setMessage(error.message);  
  return;  
}  

setMessage("Product deleted successfully!");  
await loadProducts();

}

return (
<main className="min-h-screen bg-[#f8f1e8] p-4 md:p-8">
<div className="mx-auto max-w-6xl">

<h1 className="mb-6 text-3xl font-bold text-[#654321]">  
      Product Management  
    </h1>  

    <form  
      onSubmit={saveProduct}  
      className="mb-8 space-y-4 rounded-xl bg-white p-6 shadow"  
    >  
      <h2 className="text-xl font-semibold text-[#654321]">  
        {editingId ? "Edit Product" : "Add New Product"}  
      </h2>  

      <input  
        required  
        value={name}  
        onChange={(e) => setName(e.target.value)}  
        placeholder="Product Name"  
        className="w-full rounded-lg border p-3"  
      />  

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">  
        <div>  
          <label className="mb-2 block font-medium">  
            Product Price (৳)  
          </label>  

          <input  
            required  
            type="number"  
            min="0.01"  
            step="0.01"  
            value={price}  
            onChange={(e) => setPrice(e.target.value)}  
            placeholder="Price"  
            className="w-full rounded-lg border p-3"  
          />  
        </div>  

        <div>  
          <label className="mb-2 block font-medium">  
            Discount Percentage (%)  
          </label>  

          <input  
            type="number"  
            min="0"  
            max="100"  
            step="1"  
            value={discountPercent}  
            onChange={(e) => setDiscountPercent(e.target.value)}  
            placeholder="0"  
            className="w-full rounded-lg border p-3"  
          />  
        </div>  
      </div>  

      <div className="rounded-lg bg-[#f8f1e8] p-4">  
        <p className="font-semibold text-[#654321]">  
          Price Preview  
        </p>  

        <div className="mt-2 flex flex-wrap items-center gap-3">  
          {numericDiscount > 0 && (  
            <span className="text-gray-500 line-through">  
              ৳{numericPrice.toFixed(2)}  
            </span>  
          )}  

          <span className="text-xl font-bold text-[#8b5e3c]">  
            ৳{finalPrice.toFixed(2)}  
          </span>  

          {numericDiscount > 0 && (  
            <span className="rounded bg-red-100 px-3 py-1 text-sm font-bold text-red-700">  
              {numericDiscount}% OFF  
            </span>  
          )}  
        </div>  
      </div>  

      <div>  
        <label className="mb-2 block font-medium">  
          Select Category  
        </label>  

        <select  
          value={categoryId}  
          onChange={(e) => setCategoryId(e.target.value)}  
          className="w-full rounded-lg border p-3"  
        >  
          <option value="">No Category</option>  

          {categories.map((category) => (  
            <option key={category.id} value={category.id}>  
              {category.name}  
            </option>  
          ))}  
        </select>  
      </div>  

      <textarea  
        value={description}  
        onChange={(e) => setDescription(e.target.value)}  
        placeholder="Product Description"  
        className="w-full rounded-lg border p-3"  
      />  

      <div className="rounded-xl border border-[#e8d8c5] p-4">  
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">  
          <h3 className="text-lg font-bold text-[#654321]">  
            Size, Color & Stock  
          </h3>  

          <button  
            type="button"  
            onClick={addVariant}  
            className="rounded-lg bg-[#8b5e3c] px-4 py-2 text-white"  
          >  
            + Add Size / Color  
          </button>  
        </div>  

        <div className="space-y-4">  
          {variants.map((variant, index) => (  
            <div  
              key={index}  
              className="grid grid-cols-1 gap-3 rounded-lg bg-[#f8f1e8] p-3 sm:grid-cols-4"  
            >  
              <input  
                required  
                value={variant.size}  
                onChange={(e) =>  
                  updateVariant(index, "size", e.target.value)  
                }  
                placeholder="Size (S, M, L, 32)"  
                className="rounded-lg border p-3"  
              />  

              <input  
                required  
                value={variant.color}  
                onChange={(e) =>  
                  updateVariant(index, "color", e.target.value)  
                }  
                placeholder="Color (Black, White)"  
                className="rounded-lg border p-3"  
              />  

              <input  
                required  
                type="number"  
                min="0"  
                step="1"  
                value={variant.stock}  
                onChange={(e) =>  
                  updateVariant(index, "stock", e.target.value)  
                }  
                placeholder="Stock"  
                className="rounded-lg border p-3"  
              />  

              <button  
                type="button"  
                disabled={variants.length === 1}  
                onClick={() => removeVariant(index)}  
                className="rounded-lg bg-red-100 px-3 py-2 text-red-700 disabled:opacity-40"  
              >  
                Remove  
              </button>  
            </div>  
          ))}  
        </div>  

        <p className="mt-3 text-sm text-gray-600">  
          প্রতিটি Size ও Color-এর জন্য আলাদা Stock লিখবে।  
          সব Variant-এর Stock যোগ হয়ে Product Stock হবে।  
        </p>  
      </div>  

      <div className="rounded-xl border border-[#e8d8c5] p-4">  
        <h3 className="mb-2 text-lg font-bold text-[#654321]">  
          Product Image Gallery  
        </h3>  

        <p className="mb-3 text-sm text-gray-600">  
          একটি প্রোডাক্টে সর্বোচ্চ ৫টি ছবি দিতে পারবে।  
          সামনে, পেছনে, পাশ ও বিস্তারিত ছবি যোগ করো।  
        </p>  

        <p className="mb-3 text-sm font-semibold text-[#8b5e3c]">  
          ছবি: {currentImages.length + images.length} / 5  
        </p>  

        {currentImages.length > 0 && (  
          <div className="mb-4">  
            <p className="mb-2 text-sm font-semibold">  
              Saved Images  
            </p>  

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">  
              {currentImages.map((url, index) => (  
                <div key={url} className="relative">  
                  <img  
                    src={url}  
                    alt={`Product ${index + 1}`}  
                    className="h-28 w-full rounded-lg border object-cover"  
                  />  

                  <button  
                    type="button"  
                    onClick={() => removeCurrentImage(index)}  
                    className="absolute right-1 top-1 rounded-full bg-red-600 px-2 py-1 text-xs text-white"  
                  >  
                    ✕  
                  </button>  

                  <p className="mt-1 text-center text-xs text-gray-600">  
                    Image {index + 1}  
                  </p>  
                </div>  
              ))}  
            </div>  
          </div>  
        )}  

        {images.length > 0 && (  
          <div className="mb-4">  
            <p className="mb-2 text-sm font-semibold">  
              New Images  
            </p>  

            <div className="space-y-2">  
              {images.map((file, index) => (  
                <div  
                  key={`${file.name}-${index}`}  
                  className="flex items-center justify-between gap-2 rounded-lg bg-[#f8f1e8] p-3"  
                >  
                  <span className="truncate text-sm">  
                    {file.name}  
                  </span>  

                  <button  
                    type="button"  
                    onClick={() => removeNewImage(index)}  
                    className="shrink-0 rounded bg-red-100 px-3 py-1 text-sm text-red-700"  
                  >  
                    Remove  
                  </button>  
                </div>  
              ))}  
            </div>  
          </div>  
        )}  

        <input  
          type="file"  
          accept="image/*"  
          multiple  
          disabled={currentImages.length + images.length >= 5}  
          onChange={(e) => {  
            selectImages(e.target.files);  
            e.target.value = "";  
          }}  
          className="w-full rounded-lg border p-3 disabled:opacity-50"  
        />  

        <p className="mt-2 text-xs text-gray-500">  
          JPG, PNG বা WebP ছবি ব্যবহার করতে পারো।  
        </p>  
      </div>  

      <label className="flex items-center gap-2">  
        <input  
          type="checkbox"  
          checked={isActive}  
          onChange={(e) => setIsActive(e.target.checked)}  
        />  
        Active Product  
      </label>  

      <div className="flex flex-wrap gap-3">  
        <button  
          type="submit"  
          disabled={loading}  
          className="rounded-lg bg-[#8b5e3c] px-6 py-3 text-white disabled:opacity-50"  
        >  
          {loading  
            ? "Saving..."  
            : editingId  
              ? "Update Product"  
              : "Add Product"}  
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

    <section className="rounded-xl bg-white p-6 shadow">  
      <h2 className="mb-4 text-xl font-semibold text-[#654321]">  
        All Products ({products.length})  
      </h2>  

      {products.length === 0 ? (  
        <p>No products found.</p>  
      ) : (  
        <div className="space-y-4">  
          {products.map((product) => {  
            const category = categories.find(  
              (item) => item.id === product.category_id  
            );  

            const thumbnail =  
              product.image_urls?.[0] || product.image_url;  

            const discount = product.discount_percent || 0;  
            const discountedPrice =  
              Number(product.price) -  
              (Number(product.price) * discount) / 100;  

            return (  
              <div  
                key={product.id}  
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"  
              >  
                <div className="flex items-center gap-4">  
                  {thumbnail && (  
                    <img  
                      src={thumbnail}  
                      alt={product.name}  
                      className="h-20 w-20 rounded-lg border object-cover"  
                    />  
                  )}  

                  <div>  
                    <h3 className="font-semibold">  
                      {product.name}  
                    </h3>  

                    <p className="text-sm text-gray-600">  
                      Original Price: ৳{Number(product.price).toFixed(2)}  
                    </p>  

                    <p className="text-sm text-red-600">  
                      Discount: {discount}%  
                    </p>  

                    <p className="text-sm font-bold text-[#8b5e3c]">  
                      Final Price: ৳{discountedPrice.toFixed(2)}  
                    </p>  

                    <p className="text-sm text-gray-600">  
                      Total Stock: {product.stock}  
                    </p>  

                    <p className="text-sm text-gray-600">  
                      Category: {category?.name || "No Category"}  
                    </p>  

                    <p className="text-sm text-gray-600">  
                      Images: {  
                        product.image_urls?.length ||  
                        (product.image_url ? 1 : 0)  
                      }  
                    </p>  

                    <p className="text-sm">  
                      {product.is_active ? "Active" : "Inactive"}  
                    </p>  
                  </div>  
                </div>  

                <div className="flex gap-2">  
                  <button  
                    type="button"  
                    onClick={() => editProduct(product)}  
                    className="rounded-lg bg-pink-100 px-4 py-2"  
                  >  
                    Edit  
                  </button>  

                  <button  
                    type="button"  
                    onClick={() => deleteProduct(product.id)}  
                    className="rounded-lg bg-red-100 px-4 py-2 text-red-700"  
                  >  
                    Delete  
                  </button>  
                </div>  
              </div>  
            );  
          })}  
        </div>  
      )}  
    </section>  
  </div>  
</main>

);
}