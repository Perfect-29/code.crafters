import "server-only";

export type EnquiryNotificationData = {
  id: string;
  submission_key: string;
  created_at: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  service: string;
  budget: string;
  description: string;
  whatsapp_status: string;
  whatsapp_attempt_count: number;
  whatsapp_part_index: number;
  whatsapp_part_count: number;
  whatsapp_message_ids: unknown;
  whatsapp_part_statuses: unknown;
  email_status: string;
  email_attempt_count: number;
  email_first_attempt_at: string | null;
};

export type ProviderResult =
  | { kind: "accepted"; messageId: string }
  | { kind: "retry"; error: string; retryAfterSeconds?: number }
  | { kind: "failed" | "unknown" | "not_configured"; error: string };

function isConfigured(...values: (string | undefined)[]) {
  return values.every((value) => Boolean(value?.trim()));
}

export function isWhatsAppConfigured() {
  const apiVersion = process.env.WHATSAPP_GRAPH_API_VERSION || "v27.0";
  return (
    isConfigured(
      process.env.WHATSAPP_ACCESS_TOKEN,
      process.env.WHATSAPP_PHONE_NUMBER_ID,
      process.env.WHATSAPP_ADMIN_NUMBER,
      process.env.WHATSAPP_TEMPLATE_NAME,
      process.env.WHATSAPP_TEMPLATE_LANGUAGE,
      process.env.WHATSAPP_ADMIN_OPT_IN_CONFIRMED,
    ) &&
    process.env.WHATSAPP_ADMIN_OPT_IN_CONFIRMED === "true" &&
    /^v\d+\.\d+$/.test(apiVersion) &&
    /^\d{8,15}$/.test(process.env.WHATSAPP_ADMIN_NUMBER?.replace(/\D/g, "") ?? "")
  );
}

export function isEmailConfigured() {
  return isConfigured(
    process.env.RESEND_API_KEY,
    process.env.ENQUIRY_TO_EMAIL,
    process.env.ENQUIRY_FROM_EMAIL,
  );
}

function cleanText(value: string | null) {
  return (value ?? "Not provided")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim() || "Not provided";
}

export function formatEnquiryDetails(enquiry: EnquiryNotificationData) {
  return [
    `Enquiry ID: ${enquiry.id}`,
    `Submitted: ${new Date(enquiry.created_at).toISOString()}`,
    `Name: ${cleanText(enquiry.name)}`,
    `Email: ${cleanText(enquiry.email)}`,
    `Phone: ${cleanText(enquiry.phone)}`,
    `Company: ${cleanText(enquiry.company)}`,
    `Service: ${cleanText(enquiry.service)}`,
    `Budget: ${cleanText(enquiry.budget)}`,
    "Project message:",
    cleanText(enquiry.description),
  ].join("\n");
}

export function buildWhatsAppTemplateParts(enquiry: EnquiryNotificationData) {
  const characters = Array.from(formatEnquiryDetails(enquiry));
  const chunks: string[] = [];
  for (let index = 0; index < characters.length; index += 850) {
    chunks.push(characters.slice(index, index + 850).join(""));
  }
  return chunks.map((chunk, index) => `Part ${index + 1}/${chunks.length}\n${chunk}`);
}

function retryAfter(response: Response) {
  const value = Number(response.headers.get("retry-after"));
  return Number.isFinite(value) && value > 0 ? Math.min(value, 6 * 60 * 60) : undefined;
}

export async function sendWhatsAppTemplatePart(
  bodyText: string,
  callbackData?: string,
): Promise<ProviderResult> {
  if (!isWhatsAppConfigured()) {
    return { kind: "not_configured", error: "WhatsApp template or opt-in configuration is missing." };
  }

  const apiVersion = process.env.WHATSAPP_GRAPH_API_VERSION || "v27.0";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!.trim();
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN!.trim();
  const recipient = process.env.WHATSAPP_ADMIN_NUMBER!.replace(/\D/g, "");
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME!.trim();
  const language = process.env.WHATSAPP_TEMPLATE_LANGUAGE!.trim();

  try {
    const response = await fetch(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: recipient,
          type: "template",
          template: {
            name: templateName,
            language: { code: language },
            components: [{
              type: "body",
              parameters: [{ type: "text", text: bodyText }],
            }],
          },
          ...(callbackData ? { biz_opaque_callback_data: callbackData } : {}),
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (response.status === 429) {
      return {
        kind: "retry",
        error: "WhatsApp rate limit rejected the message.",
        ...(retryAfter(response) ? { retryAfterSeconds: retryAfter(response) } : {}),
      };
    }
    if (!response.ok) {
      console.error("WhatsApp Cloud API rejected an enquiry notification:", response.status);
      return {
        kind: response.status >= 500 ? "unknown" : "failed",
        error: `WhatsApp API returned HTTP ${response.status}.`,
      };
    }

    const result: unknown = await response.json();
    if (
      typeof result === "object" &&
      result !== null &&
      "messages" in result &&
      Array.isArray(result.messages) &&
      typeof result.messages[0]?.id === "string"
    ) {
      return { kind: "accepted", messageId: result.messages[0].id };
    }
    return { kind: "unknown", error: "WhatsApp API response did not include a message ID." };
  } catch (error) {
    console.error("WhatsApp Cloud API request failed:", error);
    return {
      kind: "unknown",
      error: "The WhatsApp API outcome is unknown; automatic retry was withheld to prevent duplicates.",
    };
  }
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

export async function sendEnquiryEmail(
  enquiry: EnquiryNotificationData,
): Promise<ProviderResult> {
  if (!isEmailConfigured()) {
    return { kind: "not_configured", error: "Resend email configuration is missing." };
  }

  const text = formatEnquiryDetails(enquiry);
  const html = text
    .split("\n")
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `enquiry-${enquiry.submission_key}-admin-email`,
      },
      body: JSON.stringify({
        from: process.env.ENQUIRY_FROM_EMAIL!.trim(),
        to: [process.env.ENQUIRY_TO_EMAIL!.trim()],
        reply_to: enquiry.email,
        subject: `New project enquiry — ${cleanText(enquiry.name)}`,
        html,
        text,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 429 || response.status >= 500) {
      return {
        kind: "retry",
        error: `Resend returned HTTP ${response.status}.`,
        ...(retryAfter(response) ? { retryAfterSeconds: retryAfter(response) } : {}),
      };
    }
    if (!response.ok) {
      console.error("Resend rejected an enquiry notification:", response.status);
      return { kind: "failed", error: `Resend returned HTTP ${response.status}.` };
    }
    const result: unknown = await response.json();
    if (typeof result === "object" && result !== null && "id" in result && typeof result.id === "string") {
      return { kind: "accepted", messageId: result.id };
    }
    return { kind: "unknown", error: "Resend response did not include an email ID." };
  } catch (error) {
    console.error("Resend enquiry notification request failed:", error);
    return {
      kind: "retry",
      error: "Resend request failed; it can be retried safely with the same idempotency key.",
    };
  }
}
