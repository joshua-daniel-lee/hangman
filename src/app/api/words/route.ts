import { NextResponse } from "next/server";
import { ensureDatabaseReady } from "@/server/db/init";
import { ValidationError } from "@/server/players";
import { addWordToBank, getWordBankSummary } from "@/server/words";

export async function GET(): Promise<NextResponse> {
  await ensureDatabaseReady();
  const summary = await getWordBankSummary();
  return NextResponse.json(summary);
}

export async function POST(request: Request): Promise<NextResponse> {
  await ensureDatabaseReady();
  try {
    const body = await request.json().catch(() => ({}));
    const result = await addWordToBank({
      word: body?.word,
      category: body?.category,
      playerId: body?.playerId,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/words error:", err);
    return NextResponse.json(
      { error: "Could not add Word to the Word Bank." },
      { status: 500 }
    );
  }
}
