import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isRecord, isRateLimited, jsonError } from "@/lib/backend";

const serviceOptions = [
  "Web Development",
  "App Development",
  "AI & ML Solutions",
  "UI/UX Design",
  "3D & Creative Design",
  "Automation Solutions",
  "Digital Marketing",
  "Software Development",
  "Custom Digital Solutions",
];
const budgetOptions = ["Under $5,000", "$5,000–$15,000", "$15,000–$50,000", "$50,000+", "Not sure yet"];
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  if (isRateLimited(request, "project-request", 5, 10 * 60 * 1000)) {
    return jsonError("Too many project requests from this connection.", 429, "RATE_LIMITED");
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return jsonError("Please submit a valid project request.", 400, "INVALID_JSON");
  }
  if (!isRecord(input)) {
    return jsonError("Please submit a valid project request.", 400, "INVALID_PAYLOAD");
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const company = typeof input.company === "string" ? input.company.trim() : "";
  const service = typeof input.service === "string" ? input.service : "";
  const budget = typeof input.budget === "string" ? input.budget : "";
  const timeline = typeof input.timeline === "string" ? input.timeline.trim().slice(0, 120) : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";

  if (
    name.length < 1 || name.length > 100 ||
    !emailPattern.test(email) || email.length > 254 ||
    phone.length > 32 ||
    company.length > 120 ||
    !serviceOptions.includes(service) ||
    (budget && !budgetOptions.includes(budget)) ||
    description.length < 20 || description.length > 4000
  ) {
    return jsonError("Check the required fields and project description.", 400, "VALIDATION_FAILED");
  }

  const supabase = createSupabaseServerClient();
  if (!supabase) {
    return jsonError("Project request storage is not configured.", 503, "BACKEND_NOT_CONFIGURED");
  }

  const { data, error } = await supabase
    .from("project_requests")
    .insert({
      name,
      email,
      phone: phone || null,
      company: company || null,
      service,
      budget: budget || null,
      timeline: timeline || null,
      description,
      status: "new",
      metadata: {},
    })
    .select("id")
    .single();

  if (error) {
    console.error("Project request persistence failure:", error.code || "unknown");
    return jsonError("Unable to save the project request.", 503, "PERSISTENCE_ERROR");
  }

  return NextResponse.json(
    { message: "Project request received.", id: data.id },
    { status: 201 },
  );
}
