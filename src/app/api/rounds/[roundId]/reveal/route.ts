import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/server/db/init";
import { ValidationError } from "@/server/players";
import { revealRoundWord } from "@/server/rounds";

export async function POST(
  _request: Request,
  context: { params: Promise<{ roundId: string }> }
): Promise<NextResponse> {
  await ensureDatabaseReady();
  try {
    const { roundId } = await context.params;
    const result = await revealRoundWord(roundId);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/rounds/[roundId]/reveal error:", err);
    return NextResponse.json(
      { error: "Could not reveal Word." },
      { status: 500 }
    );
  }
}
