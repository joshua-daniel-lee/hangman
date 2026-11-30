import { NextResponse } from "next/server";
import { AuthRequiredError, requireHouseholdId } from "@/server/auth";
import { ValidationError } from "@/server/players";
import { submitGuess } from "@/server/rounds";

export async function POST(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
): Promise<NextResponse> {
  try {
    const userId = await requireHouseholdId(request);
    const { roundId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const result = await submitGuess(roundId, body?.letter, userId);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/rounds/[roundId]/guesses error:", err);
    return NextResponse.json(
      { error: "Could not record Guess." },
      { status: 500 }
    );
  }
}
