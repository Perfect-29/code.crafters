import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isRecord, readLimitedRequestBody } from "@/lib/backend";
import { activateEmailFallback } from "@/lib/enquiry-notification-worker";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function constantTimeMatch(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export async function GET(request: NextRequest) {
  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
  const params = request.nextUrl.searchParams;
  const challenge = params.get("hub.challenge");
  if (
    verifyToken &&
    params.get("hub.mode") === "subscribe" &&
    constantTimeMatch(params.get("hub.verify_token") ?? "", verifyToken)
  ) {
    return new NextResponse(challenge ?? "", { status: 200 });
  }
  return NextResponse.json({ error: "Webhook verification failed." }, { status: 403 });
}

export async function POST(request: NextRequest) {
  const appSecret = process.env.META_APP_SECRET;
  if (!appSecret) {
    return NextResponse.json({ error: "Webhook signature verification is not configured." }, { status: 503 });
  }

  const bodyResult = await readLimitedRequestBody(request, 256_000);
  if (bodyResult.kind === "too_large") {
    return NextResponse.json({ error: "Webhook payload is too large." }, { status: 413 });
  }
  if (bodyResult.kind === "invalid") {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
  const rawBody = bodyResult.body;
  const signature = request.headers.get("x-hub-signature-256") ?? "";
  const expected = `sha256=${createHmac("sha256", appSecret).update(rawBody).digest("hex")}`;
  if (!constantTimeMatch(signature, expected)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
  if (!isRecord(payload) || !Array.isArray(payload.entry)) {
    return NextResponse.json({ received: true });
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Webhook storage is not configured." }, { status: 503 });
  }

  for (const entry of payload.entry) {
    if (!isRecord(entry) || !Array.isArray(entry.changes)) continue;
    for (const change of entry.changes) {
      if (!isRecord(change) || !isRecord(change.value) || !Array.isArray(change.value.statuses)) continue;
      for (const item of change.value.statuses) {
        if (!isRecord(item) || typeof item.id !== "string" || typeof item.status !== "string") continue;
        const status = item.status;
        if (!["sent", "delivered", "read", "failed"].includes(status)) continue;

        const { data: initialMatching, error: lookupError } = await supabase
          .from("enquiries")
          .select("id,whatsapp_message_ids,whatsapp_part_statuses,whatsapp_part_count,whatsapp_status")
          .contains("whatsapp_message_ids", [item.id])
          .maybeSingle();
        if (lookupError) {
          console.error("WhatsApp status lookup failure:", lookupError.code || "unknown");
          return NextResponse.json({ error: "Unable to record WhatsApp status." }, { status: 503 });
        }
        let matching = initialMatching;
        if (!matching) {
          const callbackData = typeof item.biz_opaque_callback_data === "string"
            ? item.biz_opaque_callback_data.split(":")[0]
            : null;
          if (!callbackData || !/^[0-9a-f-]{36}$/i.test(callbackData)) continue;
          const { data: callbackMatch, error: callbackError } = await supabase
            .from("enquiries")
            .select("id,whatsapp_message_ids,whatsapp_part_statuses,whatsapp_part_count,whatsapp_status")
            .eq("id", callbackData)
            .maybeSingle();
          if (callbackError) {
            console.error("WhatsApp callback lookup failure:", callbackError.code || "unknown");
            return NextResponse.json({ error: "Unable to record WhatsApp status." }, { status: 503 });
          }
          if (!callbackMatch) continue;
          matching = callbackMatch;
          const knownIds = Array.isArray(matching.whatsapp_message_ids)
            ? matching.whatsapp_message_ids
            : [];
          if (!knownIds.includes(item.id)) {
            return NextResponse.json({ error: "Message status arrived before persistence." }, { status: 503 });
          }
        }

        const errors = Array.isArray(item.errors) ? item.errors : [];
        const errorCode = isRecord(errors[0]) && typeof errors[0].code === "number"
          ? String(errors[0].code)
          : null;
        const messageIds = Array.isArray(matching.whatsapp_message_ids)
          ? matching.whatsapp_message_ids.filter((id): id is string => typeof id === "string")
          : [];
        const partStatuses = Array.isArray(matching.whatsapp_part_statuses)
          ? matching.whatsapp_part_statuses.filter((partStatus): partStatus is string => typeof partStatus === "string")
          : [];
        const partIndex = messageIds.indexOf(item.id);
        if (partIndex >= 0) {
          while (partStatuses.length < messageIds.length) partStatuses.push("accepted");
          const previousStatus = partStatuses[partIndex];
          const incomingStatus = status === "failed" ? "failed" : status === "read" ? "read" : status;
          if (!["failed", "delivered", "read"].includes(previousStatus ?? "")) {
            partStatuses[partIndex] = incomingStatus;
          }
        }
        const hasPartFailure = partStatuses.includes("failed");
        const allPartsDelivered = matching.whatsapp_part_count > 0 &&
          partStatuses.length === matching.whatsapp_part_count &&
          partStatuses.every((partStatus) => partStatus === "delivered" || partStatus === "read");
        const globalStatus = hasPartFailure
          ? "failed"
          : allPartsDelivered
            ? "delivered"
            : matching.whatsapp_status;
        const { error: updateError } = await supabase
          .from("enquiries")
          .update({
            whatsapp_status: globalStatus,
            whatsapp_part_statuses: partStatuses,
            whatsapp_last_error: hasPartFailure
              ? `Meta delivery failed${errorCode ? ` (${errorCode})` : ""}.`
              : null,
          })
          .eq("id", matching.id);
        if (updateError) {
          console.error("WhatsApp status update failure:", updateError.code || "unknown");
          return NextResponse.json({ error: "Unable to record WhatsApp status." }, { status: 503 });
        }
        if (status === "failed") await activateEmailFallback(supabase, matching.id);
      }
    }
  }

  return NextResponse.json({ received: true });
}
