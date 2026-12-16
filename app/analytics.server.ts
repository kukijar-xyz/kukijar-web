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

export function composerOpened(
  request: Request,
  userId: string | undefined,
  draft: boolean,
) {
  if (
    !userId ||
    request.method !== "GET" ||
    request.signal.aborted ||
    request.headers.get("sec-purpose")?.includes("prefetch") ||
    request.headers.get("purpose") === "prefetch"
  ) {
    return;
  }

  capture(userId, "composer_opened", { draft });
}

function capture(
  distinctId: string,
  event: string,
  properties: Record<string, unknown>,
) {
  const config = posthogConfig();
  if (!config) {
    return;
  }

  void fetch(config.host + "/i/v0/e/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(5000),
    body: JSON.stringify({
      api_key: config.key,
      event,
      distinct_id: distinctId,
      timestamp: new Date().toISOString(),
      properties,
    }),
  })
    .then((response) => {
      if (!response.ok) {
        console.warn("PostHog rejected event", event, response.status);
      }

      return response.body?.cancel();
    })
    .catch(() => {
      console.warn("PostHog delivery failed", event);
    });
}
