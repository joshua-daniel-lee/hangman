import { NextResponse } from "next/server";
import { hasSupabaseServerEnv } from "@/lib/supabase/server";
import { resolveHouseholdSession } from "@/server/auth";

export async function GET(request: Request): Promise<NextResponse>;
export async function GET(): Promise<NextResponse>;
export async function GET(request?: Request): Promise<NextResponse> {
  const user = await resolveHouseholdSession(request);
  return NextResponse.json({
    authenticated: Boolean(user),
    supabaseConfigured: hasSupabaseServerEnv(),
    user,
  });
}
