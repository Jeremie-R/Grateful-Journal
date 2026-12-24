import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Mood } from "@/components/Mood";
import { CATCH_ANDROID_PORT } from "@/lib/android";
import appCss from "../styles.css?url";

function Message({
  level,
  title,
  children,
}: {
  level: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <Mood level={level} full size={130} />
      <h1 className="mt-4 text-3xl text-balance">{title}</h1>
      <div className="mt-6 flex flex-wrap justify-center gap-2">{children}</div>
    </main>
  );
}

const button = "grid h-13 place-items-center rounded-full px-7 text-base font-semibold";

function NotFoundComponent() {
  return (
    <Message level={2} title="There’s no page here">
      <Link to="/" className={`${button} bg-primary text-primary-foreground`}>
        Go to today
      </Link>
    </Message>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <Message level={1} title="This page didn’t load">
      <button
        onClick={() => {
          void router.invalidate();
          reset();
        }}
        className={`${button} bg-primary text-primary-foreground`}
      >
        Try again
      </button>
      <a href="/" className={`${button} bg-secondary`}>
        Go to today
      </a>
    </Message>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Grateful, a daily gratitude journal" },
      {
        name: "description",
        content: "Tap how you feel, keep a few words, and watch your days turn into colours.",
      },
      { name: "author", content: "Grateful" },
      { property: "og:title", content: "Grateful, a daily gratitude journal" },
      {
        property: "og:description",
        content: "Tap how you feel, keep a few words, and watch your days turn into colours.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Grateful, a daily gratitude journal" },
      {
        name: "twitter:description",
        content: "Tap how you feel, keep a few words, and watch your days turn into colours.",
      },
      { property: "og:image", content: "https://grateful.app.roberrini.com/og-image.png" },
      { name: "twitter:image", content: "https://grateful.app.roberrini.com/og-image.png" },
      // PWA / iOS home-screen standalone app
      { name: "theme-color", content: "#ffffff" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "default" },
      { name: "apple-mobile-web-app-title", content: "Grateful" },
    ],
    scripts: [{ children: CATCH_ANDROID_PORT }],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "icon", type: "image/svg+xml", href: "/icon.svg" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
    </QueryClientProvider>
  );
}
