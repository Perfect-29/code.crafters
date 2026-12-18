import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isRecord, jsonError, requireAdmin } from "@/lib/backend";

const statuses = ["new", "contacted", "qualified", "closed", "spam"];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const admin = await requireAdmin(request);
  if (!admin) return jsonError("Unauthorized.", 401, "UNAUTHORIZED");

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return jsonError("Invalid JSON.", 400, "INVALID_JSON");
  }
  if (!isRecord(input) || typeof input.status !== "string" || !statuses.includes(input.status)) {
    return jsonError("Invalid enquiry status.", 400, "VALIDATION_FAILED");
  }

  const { id } = await context.params;
  const supabase = createSupabaseServerClient();
  if (!supabase) return jsonError("Database is not configured.", 503, "BACKEND_NOT_CONFIGURED");

  const { data, error } = await supabase
    .from("enquiries")
    .update({ status: input.status, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id,status,updated_at")
    .maybeSingle();
  if (error) {
    console.error("Admin enquiry update failure:", error.code || "unknown");
    return jsonError("Unable to update enquiry.", 503, "PERSISTENCE_ERROR");
  }
  if (!data) return jsonError("Enquiry not found.", 404, "NOT_FOUND");

  return NextResponse.json({ enquiry: data });
}
