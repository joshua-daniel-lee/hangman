import { NextResponse } from "next/server";
import {
  advanceMatchTurn,
  finishMatch,
  getMatchById,
} from "@/server/matches";
import { ValidationError } from "@/server/players";

export async function GET(
  _request: Request,
  context: { params: Promise<{ matchId: string }> }
): Promise<NextResponse> {
  try {
    const { matchId } = await context.params;
    const match = await getMatchById(matchId);
    return NextResponse.json({ match });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    console.error("GET /api/matches/[matchId] error:", err);
    return NextResponse.json(
      { error: "Could not load Match." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ matchId: string }> }
): Promise<NextResponse> {
  try {
    const { matchId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const action = body?.action;

    if (
      action !== undefined &&
      action !== null &&
      action !== "advance" &&
      action !== "finish"
    ) {
      return NextResponse.json(
        { error: "Match action must be 'advance' or 'finish'." },
        { status: 400 }
      );
    }

    const result =
      action === "finish"
        ? await finishMatch(matchId)
        : await advanceMatchTurn(matchId, {
            difficultyTier: body?.difficultyTier,
          });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/matches/[matchId] error:", err);
    return NextResponse.json(
      { error: "Could not advance Match turn." },
      { status: 500 }
    );
  }
}
