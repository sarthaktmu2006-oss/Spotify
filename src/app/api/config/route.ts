import { NextResponse } from "next/server";

import { readEnv } from "@/lib/env";
import { isJamendoConfigured } from "@/lib/jamendo";

/**
 * Runtime configuration probe used by the UI to show a friendly setup state
 * instead of hammering the catalog endpoints when a key is missing.
 */
export async function GET() {
  const env = readEnv();

  return NextResponse.json(
    {
      supabaseConfigured: Boolean(env.supabase),
      jamendoConfigured: isJamendoConfigured(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
