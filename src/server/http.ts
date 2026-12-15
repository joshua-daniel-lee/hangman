import { NextResponse } from "next/server";
import { AuthRequiredError, requireHouseholdId } from "@/server/auth";
import { NotFoundError } from "@/server/badges";
import { ValidationError } from "@/server/players";

export interface ApiErrorOptions {
  logLabel?: string;
  validationStatus?: number;
}

/**
 * Maps known auth and domain errors to JSON HTTP responses and logs unexpected failures.
 */
export function handleApiError(
  error: unknown,
  fallbackMessage: string,
  options?: ApiErrorOptions
): NextResponse {
  if (error instanceof AuthRequiredError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }
  if (error instanceof NotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
  if (error instanceof ValidationError) {
    return NextResponse.json(
      { error: error.message },
      { status: options?.validationStatus ?? 400 }
    );
  }
  const label = options?.logLabel ? `${options.logLabel} error:` : "API error:";
  console.error(label, error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}

/**
 * Resolves the authenticated household ID and runs the route handler with standard error handling.
 */
export async function withHouseholdRoute(
  request: Request | undefined,
  fallbackMessage: string,
  handler: (householdId: string) => Promise<NextResponse>,
  options?: ApiErrorOptions
): Promise<NextResponse> {
  try {
    const householdId = await requireHouseholdId(request);
    return await handler(householdId);
  } catch (error) {
    return handleApiError(error, fallbackMessage, options);
  }
}
