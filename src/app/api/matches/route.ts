import { NextResponse } from "next/server";
import { AuthRequiredError, requireHouseholdId } from "@/server/auth";
import { createMatch, getLatestActiveMatch } from "@/server/matches";
import { ValidationError } from "@/server/players";

export async function GET(request: Request): Promise<NextResponse>;
export async function GET(): Promise<NextResponse>;
export async function GET(request?: Request): Promise<NextResponse> {
  try {
    const userId = await requireHouseholdId(request);
    const match = await getLatestActiveMatch(userId);
    return NextResponse.json({ match });
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    console.error("GET /api/matches error:", err);
    return NextResponse.json(
      { error: "Could not load active Match." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const userId = await requireHouseholdId(request);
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
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      return NextResponse.json({ error: err.message }, { status: 401 });
    }
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/matches error:", err);
    return NextResponse.json(
      { error: "Could not start Match." },
      { status: 500 }
    );
  }
}
