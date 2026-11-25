import { NextResponse } from "next/server";
import {
  getScoreboardWithXRay,
  selectOrCreatePlayer,
  ValidationError,
} from "@/server/players";

export async function GET(): Promise<NextResponse> {
  const result = await getScoreboardWithXRay();
  return NextResponse.json(result);
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json().catch(() => ({}));
    const result = await selectOrCreatePlayer(body?.name);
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
