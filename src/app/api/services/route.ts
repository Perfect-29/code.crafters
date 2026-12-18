import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { services } from "@/lib/content";

export async function GET(request: NextRequest) {
  const supabase = createSupabaseServerClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("services")
      .select("id,slug,title,summary,description,items,sort_order")
      .eq("is_published", true)
      .order("sort_order", { ascending: true });
    if (!error && data && data.length > 0) {
      return NextResponse.json({ services: data });
    }
    if (error) console.error("Public service list failure:", error.code || "unknown");
  }

  const fallback = services.map((service) => ({
    slug: service.slug,
    title: service.title,
    summary: service.description,
    description: service.detail,
    items: [...service.items],
  }));
  if (request.nextUrl.searchParams.get("fallback") === "0") {
    return NextResponse.json({ error: "Service content is unavailable." }, { status: 503 });
  }
  return NextResponse.json({ services: fallback });
}
