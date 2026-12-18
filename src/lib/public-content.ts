import { cache } from "react";
import { cacheLife } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { projects, services } from "@/lib/content";

export const getPublicService = cache(async (slug: string) => {
  "use cache";
  cacheLife("minutes");

  const fallback = services.find((service) => service.slug === slug);
  const supabase = createSupabaseServerClient();
  if (!supabase) return fallback;

  const { data, error } = await supabase
    .from("services")
    .select("slug,title,summary,description,items,sort_order")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) console.error("Public service detail failure:", error.code || "unknown");
  if (!data) return fallback;

  const items = Array.isArray(data.items)
    ? data.items.filter((item): item is string => typeof item === "string")
    : [];
  return {
    slug: data.slug,
    number: fallback?.number ?? String(Math.max(1, data.sort_order || 1)).padStart(2, "0"),
    title: data.title,
    description: data.summary,
    detail: data.description || data.summary,
    items,
  };
});

export const getPublicProject = cache(async (slug: string) => {
  "use cache";
  cacheLife("minutes");

  const fallback = projects.find((project) => project.slug === slug);
  const supabase = createSupabaseServerClient();
  if (!supabase) return fallback;

  const { data, error } = await supabase
    .from("projects")
    .select("slug,name,category,summary,brief,artwork_type")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error) console.error("Public project detail failure:", error.code || "unknown");
  if (!data) return fallback;

  const artworkTypes = new Set(["beauty", "estate", "transit", "safety", "studio"]);
  const type = typeof data.artwork_type === "string" && artworkTypes.has(data.artwork_type)
    ? data.artwork_type
    : fallback?.type ?? "studio";
  const description = data.summary || fallback?.description || data.name;
  return {
    slug: data.slug,
    name: data.name,
    category: data.category || fallback?.category || "Digital experience",
    description,
    brief: data.brief || fallback?.brief || description,
    type,
  };
});
