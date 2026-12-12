import { createClient } from "@/lib/supabase/server";

export default async function TestSupabasePage() {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("products")
    .select("id")
    .limit(1);

  return (
    <main className="min-h-screen bg-[#f8f3eb] p-10 text-[#49382c]">
      <h1 className="text-3xl font-bold">
        Supabase Connection Test
      </h1>

      {error ? (
        <p className="mt-5 text-red-600">
          Connection Error: {error.message}
        </p>
      ) : (
        <p className="mt-5 text-green-700">
          Supabase Connected Successfully!
        </p>
      )}
    </main>
  );
}