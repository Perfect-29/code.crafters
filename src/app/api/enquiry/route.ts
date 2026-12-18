import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isRateLimited } from "@/lib/backend";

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export async function POST(request: NextRequest) {
  if (isRateLimited(request, "enquiry", 5, 10 * 60 * 1000)) {
    return NextResponse.json(
      { message: "Too many enquiries from this connection. Please try again later." },
      { status: 429 },
    );
  }
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ message: "Please submit a valid enquiry." }, { status: 400 });
  }
  if (!isRecord(input)) {
    return NextResponse.json({ message: "Please submit a valid enquiry." }, { status: 400 });
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const phone = typeof input.phone === "string" ? input.phone.trim() : "";
  const company = typeof input.company === "string" ? input.company.trim() : "";
  const service = typeof input.service === "string" ? input.service : "";
  const budget = typeof input.budget === "string" ? input.budget : "";
  const description = typeof input.description === "string" ? input.description.trim() : "";

  if (
    name.length < 1 || name.length > 100 ||
    !emailPattern.test(email) || email.length > 254 ||
    phone.length > 32 ||
    company.length > 120 ||
    !serviceOptions.includes(service) ||
    !budgetOptions.includes(budget) ||
    description.length < 20 || description.length > 4000
  ) {
    return NextResponse.json(
      { message: "Check the required fields and make sure your project description is at least 20 characters." },
      { status: 400 },
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  const recipient = process.env.ENQUIRY_TO_EMAIL;
  const sender = process.env.ENQUIRY_FROM_EMAIL;
  let persisted = false;
  const supabase = createSupabaseServerClient();
  if (supabase) {
    const { error } = await supabase.from("enquiries").insert({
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
    });
    if (error) {
      console.error("Enquiry persistence failure:", error.code || "unknown");
      return NextResponse.json(
        { message: "We couldn’t save your enquiry right now. Please try again shortly." },
        { status: 503 },
      );
    }
    persisted = true;
  }

  const escaped = {
    name: escapeHtml(name),
    email: escapeHtml(email),
    phone: escapeHtml(phone || "Not provided"),
    company: escapeHtml(company || "Not provided"),
    service: escapeHtml(service),
    budget: escapeHtml(budget),
    description: escapeHtml(description).replace(/\r?\n/g, "<br />"),
  };
  if (apiKey && recipient && sender) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: sender,
          to: [recipient],
          reply_to: email,
          subject: `New project enquiry — ${name}`,
          html: `<h2>New project enquiry</h2><p><strong>Name:</strong> ${escaped.name}</p><p><strong>Email:</strong> ${escaped.email}</p><p><strong>Phone:</strong> ${escaped.phone}</p><p><strong>Company:</strong> ${escaped.company}</p><p><strong>Service:</strong> ${escaped.service}</p><p><strong>Budget:</strong> ${escaped.budget}</p><p><strong>Project:</strong><br />${escaped.description}</p>`,
        }),
        cache: "no-store",
      });
      if (!response.ok) {
        console.error("Enquiry email provider returned an error", response.status);
        if (!persisted) {
          return NextResponse.json(
            { message: "We couldn’t send your enquiry right now. Please try again or email us directly." },
            { status: 502 },
          );
        }
      }
    } catch (error) {
      console.error("Enquiry email request failed", error);
      if (!persisted) {
        return NextResponse.json(
          { message: "We couldn’t send your enquiry right now. Please try again or email us directly." },
          { status: 502 },
        );
      }
    }
  } else if (!persisted) {
    return NextResponse.json(
      { message: "Enquiry email is not configured yet. Please use the listed contact channels." },
      { status: 503 },
    );
  }

  return NextResponse.json({ message: "Enquiry sent." }, { status: 200 });
}
