import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { jsonError, requireAdmin } from "@/lib/backend";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) return jsonError("Unauthorized.", 401, "UNAUTHORIZED");

  const status = request.nextUrl.searchParams.get("status");
  const limit = Math.min(Number(request.nextUrl.searchParams.get("limit") || 50), 100);
  const supabase = createSupabaseServerClient();
  if (!supabase) return jsonError("Database is not configured.", 503, "BACKEND_NOT_CONFIGURED");

  let query = supabase
    .from("enquiries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(Number.isFinite(limit) && limit > 0 ? limit : 50);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) {
    console.error("Admin enquiry list failure:", error.code || "unknown");
    return jsonError("Unable to load enquiries.", 503, "PERSISTENCE_ERROR");
  }
  return NextResponse.json({ enquiries: data });
}
