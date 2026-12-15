import { NextResponse } from "next/server";
import { withHouseholdRoute } from "@/server/http";
import { listScoreboard, selectOrCreatePlayer } from "@/server/players";

export async function GET(request: Request): Promise<NextResponse>;
export async function GET(): Promise<NextResponse>;
export async function GET(request?: Request): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not load Players right now.",
    async (userId) => {
      const scoreboard = await listScoreboard(userId);
      return NextResponse.json({ scoreboard });
    },
    { logLabel: "GET /api/players" }
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not save Player right now. Is PostgreSQL running?",
    async (userId) => {
      const body = await request.json().catch(() => ({}));
      const result = await selectOrCreatePlayer(
        body?.name,
        body?.avatar,
        userId
      );
      return NextResponse.json(result);
    },
    { logLabel: "POST /api/players" }
  );
}
