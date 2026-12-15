import { NextResponse } from "next/server";
import { withHouseholdRoute } from "@/server/http";
import {
  advanceMatchTurn,
  finishMatch,
  getMatchById,
} from "@/server/matches";

export async function GET(
  request: Request,
  context: { params: Promise<{ matchId: string }> }
): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not load Match.",
    async (userId) => {
      const { matchId } = await context.params;
      const match = await getMatchById(matchId, userId);
      return NextResponse.json({ match });
    },
    { logLabel: "GET /api/matches/[matchId]", validationStatus: 404 }
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ matchId: string }> }
): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not advance Match turn.",
    async (userId) => {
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
          ? await finishMatch(matchId, userId)
          : await advanceMatchTurn(
              matchId,
              {
                difficultyTier: body?.difficultyTier,
              },
              userId
            );
      return NextResponse.json(result);
    },
    { logLabel: "POST /api/matches/[matchId]" }
  );
}
