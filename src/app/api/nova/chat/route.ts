import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { GoogleGenAI } from "@google/genai";
import { createHash, randomBytes } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const OWNER_COOKIE = "nova-owner";
const CONVERSATION_COOKIE = "nova-conversation";
const MAX_MESSAGES = 20;
const MAX_MESSAGE_LENGTH = 4000;
const MAX_REQUEST_BYTES = 32_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: NextRequest) {
  const raw = await request.text();
  if (Buffer.byteLength(raw, "utf8") > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!isRecord(input) || !Array.isArray(input.messages)) {
    return NextResponse.json({ error: "messages is required." }, { status: 400 });
  }
  if (input.messages.length < 1 || input.messages.length > MAX_MESSAGES) {
    return NextResponse.json({ error: `Provide between 1 and ${MAX_MESSAGES} messages.` }, { status: 400 });
  }

  const messages: ChatMessage[] = [];
  for (const message of input.messages) {
    if (!isRecord(message) || (message.role !== "user" && message.role !== "assistant") || typeof message.content !== "string") {
      return NextResponse.json({ error: "Invalid message format." }, { status: 400 });
    }
    const content = message.content.trim();
    if (!content || content.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json({ error: `Messages must be 1-${MAX_MESSAGE_LENGTH} characters.` }, { status: 400 });
    }
    messages.push({ role: message.role, content });
  }

  const suppliedConversationId =
    typeof input.conversationId === "string" ? input.conversationId : null;
  if (suppliedConversationId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(suppliedConversationId)) {
    return NextResponse.json({ error: "Invalid conversation ID." }, { status: 400 });
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) {
    return NextResponse.json(
      { error: "NOVA AI is not configured yet. Please set GEMINI_API_KEY." },
      { status: 503 },
    );
  }

  const cookieStore = await cookies();
  const cookieOwnerToken = cookieStore.get(OWNER_COOKIE)?.value;
  const ownerToken =
    cookieOwnerToken && /^[A-Za-z0-9_-]{43,128}$/.test(cookieOwnerToken)
      ? cookieOwnerToken
      : randomBytes(32).toString("base64url");
  const ownerTokenHash = createHash("sha256").update(ownerToken).digest("hex");

  const conversationId = suppliedConversationId || crypto.randomUUID();

  const supabase = createSupabaseServerClient();
  if (supabase) {
    if (suppliedConversationId) {
      const { data: ownedConversation, error: ownershipError } = await supabase
        .from("chatbot_conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("owner_token_hash", ownerTokenHash)
        .maybeSingle();

      if (ownershipError || !ownedConversation) {
        return NextResponse.json(
          { error: "Conversation not found or access denied." },
          { status: 403 },
        );
      }
    } else {
      const { error: createError } = await supabase.from("chatbot_conversations").insert({
        id: conversationId,
        owner_token_hash: ownerTokenHash,
        language: detectLanguage(messages[messages.length - 1]?.content ?? ""),
        status: "open",
      });
      if (createError) {
        return NextResponse.json(
          { error: "Unable to start a conversation right now." },
          { status: 503 },
        );
      }
    }

    const latestUser = [...messages].reverse().find((message) => message.role === "user");
    if (latestUser) {
      await supabase.from("chatbot_messages").insert({
        conversation_id: conversationId,
        role: "user",
        content: latestUser.content,
      });
    }
  }

  const systemInstruction =
    "You are NOVA, the official AI assistant of CODE.CRAFTERS. " +
    "Help visitors understand Web Development, App Development, AI & ML Solutions, UI/UX Design, " +
    "3D Websites and Creative Design, Automation Solutions, Digital Marketing, Software Development, " +
    "and Custom Digital Solutions. Speak naturally in English, Tamil or Tanglish based on the visitor. " +
    "Be professional, friendly and concise. Never invent company facts, project results, pricing, " +
    "testimonials or guarantees. If information is unavailable, say it clearly and offer human contact.";

  const contents = messages.map((message) => ({
    role: message.role === "assistant" ? "model" : "user",
    parts: [{ text: message.content }],
  }));

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let fullResponse = "";
      try {
        const ai = new GoogleGenAI({ apiKey: geminiKey });
        const result = await ai.models.generateContentStream({
          model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
          contents,
          config: {
            systemInstruction,
            temperature: 0.5,
            maxOutputTokens: 700,
          },
        });

        controller.enqueue(encoder.encode(`event: conversation\ndata: ${JSON.stringify({ conversationId })}\n\n`));
        for await (const chunk of result) {
          const text = chunk.text;
          if (!text) continue;
          fullResponse += text;
          controller.enqueue(encoder.encode(`event: delta\ndata: ${JSON.stringify({ text })}\n\n`));
        }

        if (supabase && fullResponse) {
          const { data: ownedConversation } = await supabase
            .from("chatbot_conversations")
            .select("id")
            .eq("id", conversationId)
            .eq("owner_token_hash", ownerTokenHash)
            .maybeSingle();
          if (!ownedConversation) {
            controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ message: "Conversation access denied." })}\n\n`));
            return;
          }
          await supabase.from("chatbot_messages").insert({
            conversation_id: conversationId,
            role: "assistant",
            content: fullResponse,
          });
          await supabase
            .from("chatbot_conversations")
            .update({ updated_at: new Date().toISOString(), status: "open" })
            .eq("id", conversationId)
            .eq("owner_token_hash", ownerTokenHash);
        }
        controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ conversationId })}\n\n`));
      } catch (error) {
        const message = error instanceof Error ? "NOVA could not complete that response. Please try again." : "NOVA is temporarily unavailable.";
        controller.enqueue(encoder.encode(`event: error\ndata: ${JSON.stringify({ message })}\n\n`));
      } finally {
        controller.close();
      }
    },
  });

  const response = new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Content-Type-Options": "nosniff",
    },
  });
  response.cookies.set(OWNER_COOKIE, ownerToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  response.cookies.set(CONVERSATION_COOKIE, conversationId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

function detectLanguage(text: string) {
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta";
  if (/\b(tha|nee|enna|epdi|eppadi|naan|sollu|venum)\b/i.test(text)) return "tanglish";
  return "en";
}
