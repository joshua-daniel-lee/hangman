import { NextResponse } from "next/server";
import { ValidationError } from "@/server/players";
import { submitGuess } from "@/server/rounds";

export async function POST(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
): Promise<NextResponse> {
  try {
    const { roundId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const result = await submitGuess(roundId, body?.letter);
    return NextResponse.json(result);
  } catch (err) {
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
