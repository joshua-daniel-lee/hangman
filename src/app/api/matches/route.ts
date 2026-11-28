import { NextResponse } from "next/server";
import { createMatch, getLatestActiveMatch } from "@/server/matches";
import { ValidationError } from "@/server/players";

export async function GET(): Promise<NextResponse> {
  try {
    const match = await getLatestActiveMatch();
    return NextResponse.json({ match });
  } catch (err) {
    console.error("GET /api/matches error:", err);
    return NextResponse.json(
      { error: "Could not load active Match." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json().catch(() => ({}));
    const result = await createMatch({
      mode: body?.mode,
      playerIds: body?.playerIds,
      difficultyPlan: body?.difficultyPlan,
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/matches error:", err);
    return NextResponse.json(
      { error: "Could not start Match." },
      { status: 500 }
    );
  }
}
