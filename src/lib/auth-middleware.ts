import { createMiddleware } from "@tanstack/react-start";
import { getSessionUser } from "@/lib/auth.server";

/** Rejects signed-out callers and gives the handler the caller's `userId`. */
export const requireUser = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const user = await getSessionUser();
  if (!user) throw new Error("Unauthorized");
  return next({ context: { userId: user.id } });
});
