import { NextResponse } from "next/server";
import { withHouseholdRoute } from "@/server/http";
import { submitGuess } from "@/server/rounds";

export async function POST(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not record Guess.",
    async (userId) => {
      const { roundId } = await context.params;
      const body = await request.json().catch(() => ({}));
      const result = await submitGuess(roundId, body?.letter, userId);
      return NextResponse.json(result);
    },
    { logLabel: "POST /api/rounds/[roundId]/guesses" }
  );
}
