import { NextRequest, NextResponse, after } from "next/server";
import { isRateLimited, readLimitedRequestBody } from "@/lib/backend";
import {
  isEmailConfigured,
  isWhatsAppConfigured,
} from "@/lib/enquiry-notifications";
import { processEnquiryNotifications } from "@/lib/enquiry-notification-worker";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const budgetOptions = ["Under $5,000", "$5,000–$15,000", "$15,000–$50,000", "$50,000+", "Not sure yet"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function field(value: unknown) {
  return typeof value === "string"
    ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim()
    : "";
}

function savedResponse(enquiry: { id: string; created_at: string }, duplicate = false) {
  return NextResponse.json({
    saved: true,
    duplicate,
    enquiry: { id: enquiry.id, createdAt: enquiry.created_at },
    message: "Your enquiry has been received.",
  }, { status: duplicate ? 200 : 201 });
}

export async function POST(request: NextRequest) {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > 16_000) {
    return NextResponse.json({ message: "Your enquiry is too large to submit." }, { status: 413 });
  }
  if (isRateLimited(request, "enquiry", 5, 10 * 60 * 1000)) {
    return NextResponse.json(
      { message: "Too many enquiries from this connection. Please try again later." },
      { status: 429 },
    );
  }

  const bodyResult = await readLimitedRequestBody(request, 16_000);
  if (bodyResult.kind === "too_large") {
    return NextResponse.json({ message: "Your enquiry is too large to submit." }, { status: 413 });
  }
  if (bodyResult.kind === "invalid") {
    return NextResponse.json({ message: "Please submit a valid enquiry." }, { status: 400 });
  }
  let input: unknown;
  try {
    input = JSON.parse(bodyResult.body);
  } catch {
    return NextResponse.json({ message: "Please submit a valid enquiry." }, { status: 400 });
  }
  if (!isRecord(input)) {
    return NextResponse.json({ message: "Please submit a valid enquiry." }, { status: 400 });
  }

  if (field(input.website)) {
    return NextResponse.json({ message: "This enquiry could not be accepted." }, { status: 400 });
  }

  const submissionKey = request.headers.get("idempotency-key")?.trim() ?? "";
  const name = field(input.name);
  const email = field(input.email);
  const phone = field(input.phone);
  const company = field(input.company);
  const service = field(input.service);
  const budget = field(input.budget);
  const description = field(input.description);

  if (
    !uuidPattern.test(submissionKey) ||
    name.length < 1 || name.length > 100 ||
    !emailPattern.test(email) || email.length > 254 ||
    phone.length > 32 ||
    company.length > 120 ||
    service.length < 1 || service.length > 120 ||
    !budgetOptions.includes(budget) ||
    description.length < 1 || description.length > 4000
  ) {
    return NextResponse.json(
      { message: "Check the required fields and make sure your project description is not empty." },
      { status: 400 },
    );
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { message: "Enquiry storage is not configured. Please use the listed contact channels." },
      { status: 503 },
    );
  }

  const whatsappConfigured = isWhatsAppConfigured();
  const emailConfigured = isEmailConfigured();
  const { data, error } = await supabase
    .from("enquiries")
    .insert({
      submission_key: submissionKey,
      name,
      email,
      phone: phone || null,
      company: company || null,
      service,
      budget,
      description,
      status: "new",
      source: "website",
      metadata: {},
      whatsapp_status: whatsappConfigured ? "pending" : "not_configured",
      whatsapp_next_attempt_at: whatsappConfigured ? new Date().toISOString() : null,
      email_status: whatsappConfigured ? "not_needed" : emailConfigured ? "pending" : "not_configured",
      email_next_attempt_at: !whatsappConfigured && emailConfigured ? new Date().toISOString() : null,
    })
    .select("id,created_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      const { data: existing, error: lookupError } = await supabase
        .from("enquiries")
        .select("id,created_at")
        .eq("submission_key", submissionKey)
        .maybeSingle();
      if (!lookupError && existing) return savedResponse(existing, true);
      if (lookupError) console.error("Duplicate enquiry lookup failure:", lookupError.code || "unknown");
    } else {
      console.error("Enquiry persistence failure:", error.code || "unknown");
    }
    return NextResponse.json(
      { message: "We couldn’t save your enquiry right now. Please try again shortly." },
      { status: 503 },
    );
  }

  after(async () => {
    try {
      await processEnquiryNotifications(supabase, data.id);
    } catch (notificationError) {
      console.error("Enquiry notification processing failed:", notificationError);
    }
  });

  return savedResponse(data);
}
