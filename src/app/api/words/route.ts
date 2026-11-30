import { NextResponse } from "next/server";
import { AuthRequiredError, requireHouseholdId } from "@/server/auth";
import { ValidationError } from "@/server/players";
import { addWordToBank } from "@/server/words";

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const userId = await requireHouseholdId(request);
    const body = await request.json().catch(() => ({}));
    const result = await addWordToBank(
      {
        word: body?.word,
        category: body?.category,
        playerId: body?.playerId,
      },
      userId
    );
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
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
