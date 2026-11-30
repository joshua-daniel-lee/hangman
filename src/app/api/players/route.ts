import { NextResponse } from "next/server";
import { AuthRequiredError, requireHouseholdId } from "@/server/auth";
import {
  listScoreboard,
  selectOrCreatePlayer,
  ValidationError,
} from "@/server/players";

export async function GET(request: Request): Promise<NextResponse>;
export async function GET(): Promise<NextResponse>;
export async function GET(request?: Request): Promise<NextResponse> {
  try {
    const userId = await requireHouseholdId(request);
    const scoreboard = await listScoreboard(userId);
    return NextResponse.json({ scoreboard });
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error("GET /api/players error:", err);
    return NextResponse.json(
      { error: "Could not load Players right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const userId = await requireHouseholdId(request);
    const body = await request.json().catch(() => ({}));
    const result = await selectOrCreatePlayer(
      body?.name,
      body?.avatar,
      userId
    );
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/players error:", err);
    return NextResponse.json(
      { error: "Could not save Player right now. Is PostgreSQL running?" },
      { status: 500 }
    );
  }
}
