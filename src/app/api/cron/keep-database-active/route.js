import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const { error } = await supabase.from("tools").select("id").limit(1);
  if (error) {
    console.error("Scheduled Supabase read failed:", error.message);
    return Response.json({ error: "Supabase read failed" }, { status: 500 });
  }

  return Response.json({ ok: true });
}
