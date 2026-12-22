import {
  AuthenticationRequiredError,
  resolveAuthenticatedRequest,
  type AuthenticatedRequestContext,
} from "../auth/handlers.js";
import {
  SupabaseConfigurationError,
  SupabaseRequestError,
} from "../auth/supabase.js";
import { cmsProblem } from "./http.js";

export async function requireCmsUser(
  request: Request,
): Promise<
  | { context: AuthenticatedRequestContext; response: null }
  | { context: null; response: Response }
> {
  try {
    return { context: await resolveAuthenticatedRequest(request), response: null };
  } catch (error) {
    if (error instanceof AuthenticationRequiredError) {
      return {
        context: null,
        response: cmsProblem(request, "Authentication required", 401, "AUTHENTICATION_REQUIRED"),
      };
    }
    if (error instanceof SupabaseConfigurationError) {
      return {
        context: null,
        response: cmsProblem(request, "Authentication unavailable", 503, "AUTH_NOT_CONFIGURED"),
      };
    }
    if (error instanceof SupabaseRequestError && [400, 401].includes(error.status)) {
      return {
        context: null,
        response: cmsProblem(request, "Session expired", 401, "SESSION_EXPIRED"),
      };
    }
    return {
      context: null,
      response: cmsProblem(
        request,
        "Authentication service unavailable",
        503,
        "AUTH_PROVIDER_UNAVAILABLE",
      ),
    };
  }
}
