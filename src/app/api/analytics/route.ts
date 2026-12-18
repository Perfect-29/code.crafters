import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isRecord, isRateLimited, jsonError } from "@/lib/backend";

export async function POST(request: NextRequest) {
  if (isRateLimited(request, "analytics", 60, 10 * 60 * 1000)) {
    return jsonError("Too many analytics events.", 429, "RATE_LIMITED");
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return jsonError("Invalid analytics payload.", 400, "INVALID_JSON");
  }
  if (!isRecord(input) || typeof input.eventName !== "string") {
    return jsonError("Invalid analytics payload.", 400, "INVALID_PAYLOAD");
  }

  const eventName = input.eventName.trim();
  const sessionId = typeof input.sessionId === "string" ? input.sessionId.trim().slice(0, 128) : null;
  const path = typeof input.path === "string" ? input.path.trim().slice(0, 2048) : null;
  if (eventName.length < 1 || eventName.length > 80) {
    return jsonError("Invalid event name.", 400, "VALIDATION_FAILED");
  }
  if (input.properties !== undefined && !isRecord(input.properties)) {
    return jsonError("Invalid analytics properties.", 400, "VALIDATION_FAILED");
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return jsonError("Analytics storage is not configured.", 503, "BACKEND_NOT_CONFIGURED");
  }

  const { error } = await supabase.from("analytics_events").insert({
    event_name: eventName,
    session_id: sessionId,
    path,
    properties: isRecord(input.properties) ? input.properties : {},
  });
  if (error) {
    console.error("Analytics persistence failure:", error.code || "unknown");
    return jsonError("Unable to record analytics event.", 503, "PERSISTENCE_ERROR");
  }

  return NextResponse.json({ received: true }, { status: 202 });
}
