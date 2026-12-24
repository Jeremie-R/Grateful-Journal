import {
  createAuthServer,
  extractNeonAuthCookies,
  handleAuthProxyRequest,
  type NeonAuthServer,
} from "@neon/auth/server";
import { getRequest, setCookie } from "@tanstack/react-start/server";
import { requireEnv } from "@/lib/env.server";

let server: NeonAuthServer | undefined;

function authServer() {
  return (server ??= createAuthServer({
    baseUrl: requireEnv("NEON_AUTH_BASE_URL"),
    cookieSecret: requireEnv("NEON_AUTH_COOKIE_SECRET"),
    context: () => {
      const request = getRequest();
      return {
        getCookies: () => extractNeonAuthCookies(request.headers),
        setCookie: (name, value, options) => setCookie(name, value, options),
        getHeader: (name) => request.headers.get(name),
        getOrigin: () => request.headers.get("origin") ?? new URL(request.url).origin,
        getFramework: () => "tanstack-start",
      };
    },
  }));
}

export async function getSessionUser() {
  const { data } = await authServer().getSession();
  return data?.user ?? null;
}

/**
 * Forwards /api/auth/* to Neon Auth, so session cookies belong to our own
 * domain. Safari drops them when the browser talks to Neon directly.
 */
export function proxyAuthRequest(request: Request, path: string) {
  return handleAuthProxyRequest({
    request,
    path,
    baseUrl: requireEnv("NEON_AUTH_BASE_URL"),
    cookieSecret: requireEnv("NEON_AUTH_COOKIE_SECRET"),
  });
}
