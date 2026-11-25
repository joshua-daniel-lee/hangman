import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/server/db/init";
import { ValidationError } from "@/server/players";
import { startOrResumeRound } from "@/server/rounds";

export async function POST(request: Request): Promise<NextResponse> {
  await ensureDatabaseReady();
  try {
    const body = await request.json().catch(() => ({}));
    const result = await startOrResumeRound(body?.playerId);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/rounds error:", err);
    return NextResponse.json(
      { error: "Could not start or resume Round." },
      { status: 500 }
    );
  }
}
