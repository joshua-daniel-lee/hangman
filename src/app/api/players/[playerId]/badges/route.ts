import { NextResponse } from "next/server";
import { listPlayerBadges, setPlayerPinnedBadge } from "@/server/badges";
import { withHouseholdRoute } from "@/server/http";

export async function GET(
  request: Request,
  context: { params: Promise<{ playerId: string }> }
): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not load Player Badges.",
    async (userId) => {
      const { playerId } = await context.params;
      const result = await listPlayerBadges(playerId, userId);
      return NextResponse.json(result);
    },
    { logLabel: "GET /api/players/[playerId]/badges" }
  );
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ playerId: string }> }
): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not update Pinned Badge.",
    async (userId) => {
      const { playerId } = await context.params;
      const body = await request.json().catch(() => ({}));
      const result = await setPlayerPinnedBadge(
        playerId,
        body?.pinnedBadgeId ?? null,
        userId
      );
      return NextResponse.json(result);
    },
    { logLabel: "PATCH /api/players/[playerId]/badges" }
  );
}
