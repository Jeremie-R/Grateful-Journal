import { createAuthClient } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react/adapters";

// The client is only called in the browser; SSR just needs a valid URL to construct it.
const origin = typeof window === "undefined" ? "http://localhost:3000" : window.location.origin;

export const authClient = createAuthClient(`${origin}/api/auth`, {
  adapter: BetterAuthReactAdapter(),
});
