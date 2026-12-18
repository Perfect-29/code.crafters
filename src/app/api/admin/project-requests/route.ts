import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isRecord, jsonError, requireAdmin } from "@/lib/backend";

const statuses = ["new", "reviewing", "approved", "declined", "closed"];

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) return jsonError("Unauthorized.", 401, "UNAUTHORIZED");

  const status = request.nextUrl.searchParams.get("status");
  const limit = Math.min(Number(request.nextUrl.searchParams.get("limit") || 50), 100);
  const supabase = createSupabaseServerClient();
  if (!supabase) return jsonError("Database is not configured.", 503, "BACKEND_NOT_CONFIGURED");

  let query = supabase
    .from("project_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(Number.isFinite(limit) && limit > 0 ? limit : 50);
  if (status) query = query.eq("status", status);

  const { data, error } = await query;
  if (error) {
    console.error("Admin project request list failure:", error.code || "unknown");
    return jsonError("Unable to load project requests.", 503, "PERSISTENCE_ERROR");
  }
  return NextResponse.json({ projectRequests: data });
}

export async function PATCH(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) return jsonError("Unauthorized.", 401, "UNAUTHORIZED");

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return jsonError("Invalid JSON.", 400, "INVALID_JSON");
  }
  if (
    !isRecord(input) ||
    typeof input.id !== "string" ||
    typeof input.status !== "string" ||
    !statuses.includes(input.status)
  ) {
    return jsonError("Invalid project request update.", 400, "VALIDATION_FAILED");
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) return jsonError("Database is not configured.", 503, "BACKEND_NOT_CONFIGURED");
  const { data, error } = await supabase
    .from("project_requests")
    .update({ status: input.status, updated_at: new Date().toISOString() })
    .eq("id", input.id)
    .select("id,status,updated_at")
    .maybeSingle();
  if (error) {
    console.error("Admin project request update failure:", error.code || "unknown");
    return jsonError("Unable to update project request.", 503, "PERSISTENCE_ERROR");
  }
  if (!data) return jsonError("Project request not found.", 404, "NOT_FOUND");

  return NextResponse.json({ projectRequest: data });
}
