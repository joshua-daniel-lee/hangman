import { NextResponse } from "next/server";
import { withHouseholdRoute } from "@/server/http";
import { addWordToBank } from "@/server/words";

export async function POST(request: Request): Promise<NextResponse> {
  return withHouseholdRoute(
    request,
    "Could not add Word to the Word Bank.",
    async (userId) => {
      const body = await request.json().catch(() => ({}));
      const result = await addWordToBank(
        {
          word: body?.word,
          category: body?.category,
          playerId: body?.playerId,
        },
        userId
      );
      return NextResponse.json(result, { status: 201 });
    },
    { logLabel: "POST /api/words" }
  );
}
