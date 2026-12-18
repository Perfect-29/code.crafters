import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ApiError = {
  error: string;
  code?: string;
};

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function readLimitedRequestBody(
  request: Request,
  maxBytes: number,
): Promise<{ kind: "ok"; body: string } | { kind: "too_large" } | { kind: "invalid" }> {
  const reader = request.body?.getReader();
  if (!reader) return { kind: "ok", body: "" };

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return { kind: "too_large" };
      }
      chunks.push(value);
    }
  } catch {
    return { kind: "invalid" };
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { kind: "ok", body: new TextDecoder().decode(bytes) };
}

export function jsonError(error: string, status: number, code?: string) {
  const body: ApiError = code ? { error, code } : { error };
  return NextResponse.json(body, { status });
}

export function getClientIp(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

const requestBuckets = new Map<string, { count: number; resetAt: number }>();

export function isRateLimited(
  request: NextRequest,
  scope: string,
  limit: number,
  windowMs: number,
) {
  const key = `${scope}:${getClientIp(request)}`;
  const now = Date.now();
  const bucket = requestBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    requestBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  if (bucket.count >= limit) return true;
  bucket.count += 1;
  return false;
}

export async function requireAdmin(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length).trim()
    : "";
  if (!token) return null;

  const supabase = createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("admin_profiles")
    .select("user_id, role")
    .eq("user_id", data.user.id)
    .in("role", ["owner", "admin", "editor"])
    .maybeSingle();

  if (profileError || !profile) return null;
  return { user: data.user, role: profile.role as "owner" | "admin" | "editor" };
}
