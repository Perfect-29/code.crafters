import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { projects } from "@/lib/content";

export async function GET(request: NextRequest) {
  const supabase = createSupabaseServerClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("projects")
      .select("id,slug,name,category,summary,brief,artwork_type,sort_order")
      .eq("is_published", true)
      .order("sort_order", { ascending: true });
    if (!error && data && data.length > 0) {
      return NextResponse.json({ projects: data });
    }
    if (error) console.error("Public project list failure:", error.code || "unknown");
  }

  const fallback = projects.map((project) => ({
    slug: project.slug,
    name: project.name,
    category: project.category,
    summary: project.description,
    brief: project.brief,
    artwork_type: project.type,
  }));
  if (request.nextUrl.searchParams.get("fallback") === "0") {
    return NextResponse.json({ error: "Project content is unavailable." }, { status: 503 });
  }
  return NextResponse.json({ projects: fallback });
}
