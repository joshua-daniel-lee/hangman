import { NextResponse } from "next/server";
import { withHouseholdRoute } from "@/server/http";
import { startOrResumeRound } from "@/server/rounds";

export async function POST(request: Request): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not start or resume Round.",
    async (userId) => {
      const body = await request.json().catch(() => ({}));
      const result = await startOrResumeRound(body?.playerId, undefined, userId);
      return NextResponse.json(result);
    },
    { logLabel: "POST /api/rounds" }
  );
}
