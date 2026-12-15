import { NextResponse } from "next/server";
import { withHouseholdRoute } from "@/server/http";
import { revealRoundWord } from "@/server/rounds";

export async function POST(
  request: Request,
  context: { params: Promise<{ roundId: string }> }
): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not reveal Word.",
    async (userId) => {
      const { roundId } = await context.params;
      const result = await revealRoundWord(roundId, userId);
      return NextResponse.json(result);
    },
    { logLabel: "POST /api/rounds/[roundId]/reveal" }
  );
}
