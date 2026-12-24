import { createFileRoute, redirect } from "@tanstack/react-router";

// This page's old address, for bookmarks and home-screen shortcuts.
export const Route = createFileRoute("/_authenticated/history")({
  beforeLoad: () => {
    throw redirect({ to: "/patterns", replace: true });
  },
});
