import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { retryDueEnquiryNotifications } from "@/lib/enquiry-notification-worker";

function isAuthorized(request: NextRequest, secret: string) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const expected = Buffer.from(secret);
  const supplied = Buffer.from(token);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Notification retry is not configured." }, { status: 503 });
  }
  if (!isAuthorized(request, secret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Notification storage is not configured." }, { status: 503 });
  }

  try {
    const retried = await retryDueEnquiryNotifications(supabase);
    return NextResponse.json({ retried });
  } catch (error) {
    console.error("Enquiry notification retry job failed:", error);
    return NextResponse.json({ error: "Unable to process notification retries." }, { status: 500 });
  }
}
