import "server-only";

import { isRecord } from "@/lib/backend";
import {
  buildWhatsAppTemplateParts,
  isEmailConfigured,
  isWhatsAppConfigured,
  sendEnquiryEmail,
  sendWhatsAppTemplatePart,
  type EnquiryNotificationData,
  type ProviderResult,
} from "@/lib/enquiry-notifications";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type SupabaseClient = NonNullable<ReturnType<typeof createSupabaseServerClient>>;
type NotificationChannel = "whatsapp" | "email";

function asEnquiry(value: unknown): EnquiryNotificationData | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.submission_key !== "string" ||
    typeof value.created_at !== "string" ||
    typeof value.name !== "string" ||
    typeof value.email !== "string" ||
    typeof value.service !== "string" ||
    typeof value.budget !== "string" ||
    typeof value.description !== "string"
  ) return null;

  return {
    id: value.id,
    submission_key: value.submission_key,
    created_at: value.created_at,
    name: value.name,
    email: value.email,
    phone: typeof value.phone === "string" ? value.phone : null,
    company: typeof value.company === "string" ? value.company : null,
    service: value.service,
    budget: value.budget,
    description: value.description,
    whatsapp_status: typeof value.whatsapp_status === "string" ? value.whatsapp_status : "not_configured",
    whatsapp_attempt_count: typeof value.whatsapp_attempt_count === "number" ? value.whatsapp_attempt_count : 0,
    whatsapp_part_index: typeof value.whatsapp_part_index === "number" ? value.whatsapp_part_index : 0,
    whatsapp_part_count: typeof value.whatsapp_part_count === "number" ? value.whatsapp_part_count : 0,
    whatsapp_message_ids: value.whatsapp_message_ids,
    whatsapp_part_statuses: value.whatsapp_part_statuses,
    email_status: typeof value.email_status === "string" ? value.email_status : "not_configured",
    email_attempt_count: typeof value.email_attempt_count === "number" ? value.email_attempt_count : 0,
    email_first_attempt_at: typeof value.email_first_attempt_at === "string" ? value.email_first_attempt_at : null,
  };
}

async function loadEnquiry(supabase: SupabaseClient, id: string) {
  const { data, error } = await supabase
    .from("enquiries")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("Enquiry notification lookup failure:", error.code || "unknown");
    return null;
  }
  const enquiry = asEnquiry(data);
  if (!enquiry) console.error("Enquiry notification record is missing required fields.");
  return enquiry;
}

async function updateEnquiry(
  supabase: SupabaseClient,
  id: string,
  values: Record<string, unknown>,
  expectedStatus?: { column: "whatsapp_status" | "email_status"; value: string },
) {
  let query = supabase.from("enquiries").update(values).eq("id", id);
  if (expectedStatus) query = query.eq(expectedStatus.column, expectedStatus.value);
  const { data, error } = await query.select("id").maybeSingle();
  if (error) {
    console.error("Enquiry notification status update failure:", error.code || "unknown");
    return false;
  }
  return !expectedStatus || Boolean(data);
}

function retryDelay(attempt: number, requestedSeconds?: number) {
  const exponentialSeconds = Math.min(60 * 60, 30 * 2 ** Math.max(attempt - 1, 0));
  const seconds = requestedSeconds ? Math.max(exponentialSeconds, requestedSeconds) : exponentialSeconds;
  return new Date(Date.now() + seconds * 1000).toISOString();
}

function currentMessageIds(value: unknown) {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
}

function currentPartStatuses(value: unknown) {
  return Array.isArray(value)
    ? value.filter((status): status is string => typeof status === "string")
    : [];
}

async function claimWhatsApp(supabase: SupabaseClient, id: string) {
  const current = await loadEnquiry(supabase, id);
  if (!current) return null;
  const partCount = buildWhatsAppTemplateParts(current).length;
  const { data, error } = await supabase
    .from("enquiries")
    .update({
      whatsapp_status: "sending",
      whatsapp_attempt_count: current.whatsapp_attempt_count + 1,
      whatsapp_started_at: new Date().toISOString(),
      whatsapp_part_count: partCount,
    })
    .eq("id", id)
    .eq("whatsapp_status", "pending")
    .lte("whatsapp_next_attempt_at", new Date().toISOString())
    .select("*")
    .maybeSingle();
  if (error) {
    console.error("Enquiry WhatsApp claim failure:", error.code || "unknown");
    return null;
  }
  return asEnquiry(data);
}

async function claimEmail(supabase: SupabaseClient, id: string) {
  const current = await loadEnquiry(supabase, id);
  if (!current) return null;
  const { data, error } = await supabase
    .from("enquiries")
    .update({
      email_status: "sending",
      email_attempt_count: current.email_attempt_count + 1,
      email_started_at: new Date().toISOString(),
      email_first_attempt_at: current.email_first_attempt_at ?? new Date().toISOString(),
    })
    .eq("id", id)
    .eq("email_status", "pending")
    .lte("email_next_attempt_at", new Date().toISOString())
    .select("*")
    .maybeSingle();
  if (error) {
    console.error("Enquiry email claim failure:", error.code || "unknown");
    return null;
  }
  return asEnquiry(data);
}

async function queueEmailFallback(supabase: SupabaseClient, id: string) {
  const enquiry = await loadEnquiry(supabase, id);
  if (!enquiry) return;
  const { data, error } = await supabase
    .from("enquiries")
    .select("email_status")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("Enquiry email fallback lookup failure:", error.code || "unknown");
    return;
  }
  if (["accepted", "pending", "sending", "failed"].includes(data.email_status)) return;
  await updateEnquiry(supabase, id, isEmailConfigured()
    ? {
        email_status: "pending",
        email_next_attempt_at: new Date().toISOString(),
        email_last_error: null,
      }
    : {
        email_status: "not_configured",
        email_next_attempt_at: null,
        email_last_error: "Resend is not configured.",
      });
}

async function applyProviderResult(
  supabase: SupabaseClient,
  enquiry: EnquiryNotificationData,
  channel: NotificationChannel,
  result: ProviderResult,
) {
  const prefix = channel === "whatsapp" ? "whatsapp" : "email";
  const count = channel === "whatsapp" ? enquiry.whatsapp_attempt_count : enquiry.email_attempt_count;
  const messageIdField = channel === "whatsapp" ? "whatsapp_message_ids" : "email_message_id";

  if (result.kind === "accepted") {
    const values: Record<string, unknown> = {
      [`${prefix}_status`]: "accepted",
      [`${prefix}_next_attempt_at`]: null,
      [`${prefix}_started_at`]: null,
      [`${prefix}_last_error`]: null,
    };
    if (channel === "email") values[messageIdField] = result.messageId;
    await updateEnquiry(
      supabase,
      enquiry.id,
      values,
      channel === "whatsapp" ? { column: "whatsapp_status", value: "sending" } : undefined,
    );
    return;
  }
  if (result.kind === "retry") {
    const nextAttemptAt = retryDelay(count, result.retryAfterSeconds);
    const firstEmailAttempt = Date.parse(enquiry.email_first_attempt_at ?? "");
    const emailDeadline = channel === "email"
      ? (Number.isFinite(firstEmailAttempt) ? firstEmailAttempt : Date.now()) + 20 * 60 * 60 * 1000
      : Number.POSITIVE_INFINITY;
    if (count >= 8 || nextAttemptAt >= emailDeadline) {
      await updateEnquiry(supabase, enquiry.id, {
        [`${prefix}_status`]: channel === "email" ? "unknown" : "failed",
        [`${prefix}_next_attempt_at`]: null,
        [`${prefix}_started_at`]: null,
        [`${prefix}_last_error`]: channel === "email"
          ? `${result.error} Retry stopped before the provider idempotency window expires.`
          : `${result.error} Retry limit reached.`,
      }, channel === "whatsapp" ? { column: "whatsapp_status", value: "sending" } : undefined);
      return;
    }
    await updateEnquiry(supabase, enquiry.id, {
      [`${prefix}_status`]: "pending",
      [`${prefix}_next_attempt_at`]: nextAttemptAt,
      [`${prefix}_started_at`]: null,
      [`${prefix}_last_error`]: result.error,
    }, channel === "whatsapp" ? { column: "whatsapp_status", value: "sending" } : undefined);
    return;
  }
  await updateEnquiry(supabase, enquiry.id, {
    [`${prefix}_status`]: result.kind,
    [`${prefix}_next_attempt_at`]: null,
    [`${prefix}_started_at`]: null,
    [`${prefix}_last_error`]: result.error,
  }, channel === "whatsapp" ? { column: "whatsapp_status", value: "sending" } : undefined);
}

export async function processWhatsAppNotification(supabase: SupabaseClient, id: string) {
  const existing = await loadEnquiry(supabase, id);
  if (!existing) return "unknown";
  if (existing.whatsapp_status !== "pending") return existing.whatsapp_status;
  if (!isWhatsAppConfigured()) {
    await updateEnquiry(supabase, id, {
      whatsapp_status: "not_configured",
      whatsapp_next_attempt_at: null,
      whatsapp_last_error: "WhatsApp Cloud API, approved template, or admin opt-in is not configured.",
    });
    return "not_configured";
  }
  const enquiry = await claimWhatsApp(supabase, id);
  if (!enquiry) return "skipped";
  const parts = buildWhatsAppTemplateParts(enquiry);
  const existingIds = currentMessageIds(enquiry.whatsapp_message_ids);
  const partStatuses = currentPartStatuses(enquiry.whatsapp_part_statuses);
  const startPart = Math.min(enquiry.whatsapp_part_index, parts.length);

  if (startPart >= parts.length) {
    await updateEnquiry(supabase, id, {
      whatsapp_status: "accepted",
      whatsapp_next_attempt_at: null,
      whatsapp_started_at: null,
    });
    return "accepted";
  }

  for (let index = startPart; index < parts.length; index += 1) {
    if (index > startPart) {
      const current = await loadEnquiry(supabase, id);
      if (!current || current.whatsapp_status !== "sending") return current?.whatsapp_status ?? "unknown";
    }
    const part = parts[index];
    if (!part) continue;
    const result = await sendWhatsAppTemplatePart(part, `${enquiry.id}:${index}`);
    if (result.kind !== "accepted") {
      await applyProviderResult(supabase, enquiry, "whatsapp", result);
      const current = await loadEnquiry(supabase, id);
      return current?.whatsapp_status ?? result.kind;
    }

    const messageIds = [...existingIds, result.messageId];
    const nextPartStatuses = [...partStatuses, "accepted"];
    const nextPart = index + 1;
    const finalPart = nextPart >= parts.length;
    // The webhook may have recorded a delivery failure while this part was in flight.
    const { data: persisted, error: persistenceError } = await supabase
      .from("enquiries")
      .update({
        whatsapp_part_index: nextPart,
        whatsapp_message_ids: messageIds,
        whatsapp_part_statuses: nextPartStatuses,
        whatsapp_status: finalPart ? "accepted" : "sending",
        whatsapp_next_attempt_at: null,
        whatsapp_started_at: finalPart ? null : new Date().toISOString(),
        whatsapp_last_error: null,
      })
      .eq("id", id)
      .eq("whatsapp_status", "sending")
      .select("id")
      .maybeSingle();
    if (persistenceError) {
      console.error("Unable to persist WhatsApp message progress:", persistenceError.code || "unknown");
      return "unknown";
    }
    if (!persisted) {
      const current = await loadEnquiry(supabase, id);
      return current?.whatsapp_status ?? "unknown";
    }
    existingIds.push(result.messageId);
    partStatuses.push("accepted");
  }
  return "accepted";
}

export async function processEmailNotification(supabase: SupabaseClient, id: string) {
  const existing = await loadEnquiry(supabase, id);
  if (
    existing?.email_status === "pending" &&
    existing.email_first_attempt_at &&
    Date.now() >= Date.parse(existing.email_first_attempt_at) + 20 * 60 * 60 * 1000
  ) {
    await updateEnquiry(supabase, id, {
      email_status: "unknown",
      email_next_attempt_at: null,
      email_last_error: "Retry stopped before the provider idempotency window expires.",
    }, { column: "email_status", value: "pending" });
    return "unknown";
  }
  if (!isEmailConfigured()) {
    await updateEnquiry(supabase, id, {
      email_status: "not_configured",
      email_next_attempt_at: null,
      email_last_error: "Resend is not configured.",
    });
    return "not_configured";
  }

  const enquiry = await claimEmail(supabase, id);
  if (!enquiry) return "skipped";
  const result = await sendEnquiryEmail(enquiry);
  await applyProviderResult(supabase, enquiry, "email", result);
  return result.kind;
}

export async function processEnquiryNotifications(supabase: SupabaseClient, id: string) {
  const whatsapp = await processWhatsAppNotification(supabase, id);
  if (["accepted", "delivered", "sending", "skipped"].includes(whatsapp)) return whatsapp;
  await queueEmailFallback(supabase, id);
  await processEmailNotification(supabase, id);
  return whatsapp;
}

export async function retryDueEnquiryNotifications(supabase: SupabaseClient) {
  const now = new Date().toISOString();
  const staleBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const result = { whatsapp: 0, email: 0, stale: 0 };

  const { data: staleWhatsApp, error: staleWhatsAppError } = await supabase
    .from("enquiries")
    .select("id")
    .eq("whatsapp_status", "sending")
    .lt("whatsapp_started_at", staleBefore)
    .limit(50);
  if (staleWhatsAppError) throw new Error(`Stale WhatsApp lookup failed: ${staleWhatsAppError.code || "unknown"}`);
  for (const row of staleWhatsApp ?? []) {
    const { error } = await supabase
      .from("enquiries")
      .update({
        whatsapp_status: "unknown",
        whatsapp_started_at: null,
        whatsapp_last_error: "The previous send outcome is unknown; retry withheld to prevent a duplicate.",
      })
      .eq("id", row.id)
      .eq("whatsapp_status", "sending");
    if (error) throw new Error(`Stale WhatsApp update failed: ${error.code || "unknown"}`);
    result.stale += 1;
    await queueEmailFallback(supabase, row.id);
    await processEmailNotification(supabase, row.id);
  }

  const { data: staleEmail, error: staleEmailError } = await supabase
    .from("enquiries")
    .select("id,email_attempt_count,email_first_attempt_at")
    .eq("email_status", "sending")
    .lt("email_started_at", staleBefore)
    .limit(50);
  if (staleEmailError) throw new Error(`Stale email lookup failed: ${staleEmailError.code || "unknown"}`);
  for (const row of staleEmail ?? []) {
    const idempotencyExpired = typeof row.email_first_attempt_at === "string" &&
      Date.now() >= Date.parse(row.email_first_attempt_at) + 20 * 60 * 60 * 1000;
    const stopRetry = row.email_attempt_count >= 8 || idempotencyExpired;
    const { error } = await supabase
      .from("enquiries")
      .update({
        email_status: stopRetry ? "unknown" : "pending",
        email_started_at: null,
        email_next_attempt_at: stopRetry ? null : now,
        email_last_error: stopRetry
          ? "The retry limit was reached; the delivery outcome is unknown."
          : "Retrying with the same Resend idempotency key.",
      })
      .eq("id", row.id)
      .eq("email_status", "sending");
    if (error) throw new Error(`Stale email update failed: ${error.code || "unknown"}`);
    result.stale += 1;
  }

  const { data: dueWhatsApp, error: dueWhatsAppError } = await supabase
    .from("enquiries")
    .select("id")
    .eq("whatsapp_status", "pending")
    .lte("whatsapp_next_attempt_at", now)
    .limit(50);
  if (dueWhatsAppError) throw new Error(`Due WhatsApp lookup failed: ${dueWhatsAppError.code || "unknown"}`);
  for (const row of dueWhatsApp ?? []) {
    await processEnquiryNotifications(supabase, row.id);
    result.whatsapp += 1;
  }

  const { data: dueEmail, error: dueEmailError } = await supabase
    .from("enquiries")
    .select("id")
    .eq("email_status", "pending")
    .lte("email_next_attempt_at", now)
    .limit(50);
  if (dueEmailError) throw new Error(`Due email lookup failed: ${dueEmailError.code || "unknown"}`);
  for (const row of dueEmail ?? []) {
    await processEmailNotification(supabase, row.id);
    result.email += 1;
  }
  return result;
}

export async function activateEmailFallback(supabase: SupabaseClient, id: string) {
  await queueEmailFallback(supabase, id);
  return processEmailNotification(supabase, id);
}
