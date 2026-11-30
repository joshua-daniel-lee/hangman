import { NextResponse } from "next/server";
import { AuthRequiredError, requireHouseholdId } from "@/server/auth";
import { ValidationError } from "@/server/players";
import { startOrResumeRound } from "@/server/rounds";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const userId = await requireHouseholdId(request);
    const body = await request.json().catch(() => ({}));
    const result = await startOrResumeRound(body?.playerId, undefined, userId);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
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
