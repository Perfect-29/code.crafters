import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ testimonials: [] });

  const { data, error } = await supabase
    .from("testimonials")
    .select("id,quote,author,role,company,sort_order")
    .eq("is_published", true)
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Public testimonial list failure:", error.code || "unknown");
    return NextResponse.json({ error: "Testimonials are unavailable." }, { status: 503 });
  }
  return NextResponse.json({ testimonials: data });
}
