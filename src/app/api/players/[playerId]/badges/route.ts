import { NextResponse } from "next/server";
import { AuthRequiredError, requireHouseholdId } from "@/server/auth";
import {
  listPlayerBadges,
  NotFoundError,
  setPlayerPinnedBadge,
} from "@/server/badges";
import { ValidationError } from "@/server/players";

export async function GET(
  request: Request,
  context: { params: Promise<{ playerId: string }> }
): Promise<NextResponse> {
  try {
    const userId = await requireHouseholdId(request);
    const { playerId } = await context.params;
    const result = await listPlayerBadges(playerId, userId);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("GET /api/players/[playerId]/badges error:", err);
    return NextResponse.json(
      { error: "Could not load Player Badges." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ playerId: string }> }
): Promise<NextResponse> {
  try {
    const userId = await requireHouseholdId(request);
    const { playerId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const result = await setPlayerPinnedBadge(
      playerId,
      body?.pinnedBadgeId ?? null,
      userId
    );
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof NotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("PATCH /api/players/[playerId]/badges error:", err);
    return NextResponse.json(
      { error: "Could not update Pinned Badge." },
      { status: 500 }
    );
  }
}
