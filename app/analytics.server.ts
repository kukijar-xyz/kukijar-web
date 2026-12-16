import { PostHog } from "posthog-node";

let client: PostHog | undefined;

export function posthogConfig() {
  const key = process.env.POSTHOG_KEY?.trim();
  if (
    !key ||
    process.env.NODE_ENV !== "production" ||
    process.env.KUKIJAR_MOCK === "1"
  ) {
    return null;
  }

  return {
    key,
    host:
      process.env.POSTHOG_HOST?.trim().replace(/\/+$/, "") ||
      "https://eu.i.posthog.com",
  };
}

export function isPageView(request: Request) {
  return (
    request.method === "GET" &&
    !request.signal.aborted &&
    !request.headers.get("sec-purpose")?.includes("prefetch") &&
    request.headers.get("purpose") !== "prefetch"
  );
}

export function composerOpened(
  request: Request,
  userId: string | undefined,
  draft: boolean,
) {
  if (isPageView(request)) {
    capture(userId, "composer_opened", { draft });
  }
}

export function capture(
  distinctId: string | undefined,
  event: string,
  properties: Record<string, unknown> = {},
  timestamp?: Date,
) {
  const config = posthogConfig();
  if (!config || !distinctId) {
    return;
  }

  if (!client) {
    client = new PostHog(config.key, { host: config.host });
    process.once("beforeExit", async () => {
      await client?.shutdown(5000);
    });
  }

  client.capture({ distinctId, event, properties, timestamp });
}

export function eventId(request: Request, header: string) {
  const value = request.headers.get(header);
  if (value && /^[a-zA-Z0-9_-]{1,100}$/.test(value)) {
    return value;
  }
}

export function authorProperties(request: Request) {
  return {
    author_id: eventId(request, "X-Author-ID"),
    author_handle: eventId(request, "X-Author-Handle"),
  };
}
