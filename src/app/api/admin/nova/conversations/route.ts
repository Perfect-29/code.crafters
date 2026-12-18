import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isRecord, jsonError, requireAdmin } from "@/lib/backend";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request);
  if (!admin) return jsonError("Unauthorized.", 401, "UNAUTHORIZED");

  const limit = Math.min(Number(request.nextUrl.searchParams.get("limit") || 50), 100);
  const supabase = createSupabaseServerClient();
  if (!supabase) return jsonError("Database is not configured.", 503, "BACKEND_NOT_CONFIGURED");

  const { data, error } = await supabase
    .from("chatbot_conversations")
    .select("id,language,status,created_at,updated_at")
    .order("updated_at", { ascending: false })
    .limit(Number.isFinite(limit) && limit > 0 ? limit : 50);

  if (error) {
    console.error("Admin NOVA conversation list failure:", error.code || "unknown");
    return jsonError("Unable to load NOVA conversations.", 503, "PERSISTENCE_ERROR");
  }
  return NextResponse.json({ conversations: data });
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
    !["open", "closed"].includes(input.status)
  ) {
    return jsonError("Invalid conversation update.", 400, "VALIDATION_FAILED");
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) return jsonError("Database is not configured.", 503, "BACKEND_NOT_CONFIGURED");
  const { data, error } = await supabase
    .from("chatbot_conversations")
    .update({ status: input.status, updated_at: new Date().toISOString() })
    .eq("id", input.id)
    .select("id,status,updated_at")
    .maybeSingle();
  if (error) {
    console.error("Admin NOVA conversation update failure:", error.code || "unknown");
    return jsonError("Unable to update conversation.", 503, "PERSISTENCE_ERROR");
  }
  if (!data) return jsonError("Conversation not found.", 404, "NOT_FOUND");

  return NextResponse.json({ conversation: data });
}
