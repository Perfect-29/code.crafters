import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const PUBLIC_SETTING_KEYS = ["public_contact", "public_site"];

export async function GET() {
  const supabase = createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ settings: {} });

  const { data, error } = await supabase
    .from("settings")
    .select("key,value")
    .in("key", PUBLIC_SETTING_KEYS);
  if (error) {
    console.error("Public settings list failure:", error.code || "unknown");
    return NextResponse.json({ error: "Settings are unavailable." }, { status: 503 });
  }

  const settings = Object.fromEntries((data ?? []).map((item) => [item.key, item.value]));
  return NextResponse.json({ settings });
}
