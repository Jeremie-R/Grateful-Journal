import { useEffect } from "react";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { authClient } from "@/lib/auth-client";
import { syncWidgets } from "@/lib/android";
import { startSync, useEntries } from "@/lib/sync";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const { data } = await authClient.getSession();
    if (!data?.user) {
      throw redirect({ to: "/auth" });
    }
    startSync(data.user.id, context.queryClient);
    return { user: data.user };
  },
  component: Authenticated,
});

function Authenticated() {
  const queryClient = useQueryClient();
  const { entries, isLoading, isError } = useEntries();

  useEffect(() => {
    if (!isLoading && !isError) syncWidgets(entries);
  }, [entries, isLoading, isError]);

  // A widget may bring the app back after days in the background.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible")
        void queryClient.invalidateQueries({ queryKey: ["entries"] });
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [queryClient]);

  return (
    <>
      <Outlet />
      <Toaster
        position="bottom-center"
        offset={96}
        mobileOffset={96}
        toastOptions={{
          classNames: {
            toast:
              "!rounded-full !border-0 !bg-primary !px-5 !text-base !font-semibold !text-primary-foreground !font-sans",
            actionButton:
              "!h-9 !rounded-full !bg-mood-good !px-4 !text-sm !font-semibold !text-foreground",
          },
        }}
      />
    </>
  );
}
