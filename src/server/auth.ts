import { createSupabaseServerClient, hasSupabaseServerEnv } from "@/lib/supabase/server";

export const DEFAULT_DEV_HOUSEHOLD_ID =
  "00000000-0000-0000-0000-000000000001";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface HouseholdSessionUser {
  id: string;
  email: string | null;
  isAnonymous: boolean;
  isDevBypass: boolean;
}

export class AuthRequiredError extends Error {
  constructor(
    message = "Please sign in or choose Play as Guest to continue."
  ) {
    super(message);
    this.name = "AuthRequiredError";
  }
}

export function isDevAuthBypassEnabled(): boolean {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.VERCEL === "1"
  ) {
    return false;
  }
  if (process.env.DEV_AUTH_BYPASS === "false") {
    return false;
  }
  if (process.env.DEV_AUTH_BYPASS === "true") {
    return true;
  }
  return process.env.NODE_ENV === "test";
}

export async function resolveHouseholdSession(
  request?: Request
): Promise<HouseholdSessionUser | null> {
  if (
    process.env.NODE_ENV === "test" &&
    isDevAuthBypassEnabled() &&
    request
  ) {
    const headerHousehold = request.headers.get("x-test-household-id")?.trim();
    if (headerHousehold && UUID_REGEX.test(headerHousehold)) {
      return {
        id: headerHousehold.toLowerCase(),
        email: null,
        isAnonymous: false,
        isDevBypass: true,
      };
    }
  }

  if (hasSupabaseServerEnv()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        return {
          id: user.id,
          email: user.email ?? null,
          isAnonymous: Boolean(user.is_anonymous),
          isDevBypass: false,
        };
      }
    }
  }

  if (isDevAuthBypassEnabled()) {
    return {
      id: DEFAULT_DEV_HOUSEHOLD_ID,
      email: null,
      isAnonymous: false,
      isDevBypass: true,
    };
  }

  return null;
}

export async function requireHouseholdId(request?: Request): Promise<string> {
  const session = await resolveHouseholdSession(request);
  if (!session) {
    throw new AuthRequiredError();
  }
  return session.id;
}
