import { NextResponse } from "next/server";
import {
  listScoreboard,
  selectOrCreatePlayer,
  ValidationError,
} from "@/server/players";

export async function GET(): Promise<NextResponse> {
  const scoreboard = await listScoreboard();
  return NextResponse.json({ scoreboard });
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json().catch(() => ({}));
    const result = await selectOrCreatePlayer(body?.name, body?.avatar);
    return NextResponse.json(result);
  } catch (err) {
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
