import { createFileRoute } from "@tanstack/react-router";
import { proxyAuthRequest } from "@/lib/auth.server";

const handler = ({ request, params }: { request: Request; params: { _splat?: string } }) =>
  proxyAuthRequest(request, params._splat ?? "");

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: { GET: handler, POST: handler },
  },
});
