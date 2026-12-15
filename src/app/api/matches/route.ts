import { NextResponse } from "next/server";
import { withHouseholdRoute } from "@/server/http";
import { createMatch, getLatestActiveMatch } from "@/server/matches";

export async function GET(request: Request): Promise<NextResponse>;
export async function GET(): Promise<NextResponse>;
export async function GET(request?: Request): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not load active Match.",
    async (userId) => {
      const match = await getLatestActiveMatch(userId);
      return NextResponse.json({ match });
    },
    { logLabel: "GET /api/matches" }
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not start Match.",
    async (userId) => {
      const body = await request.json().catch(() => ({}));
      const result = await createMatch(
        {
          mode: body?.mode,
          playerIds: body?.playerIds,
          difficultyPlan: body?.difficultyPlan,
        },
        userId
      );
      return NextResponse.json(result, { status: 201 });
    },
    { logLabel: "POST /api/matches" }
  );
}
