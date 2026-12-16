import type { PostHog } from "posthog-js";

let sdk: Promise<PostHog> | undefined;
let viewerId: string | undefined;

export function initAnalytics(
  config: { key: string; host: string },
  id?: string,
) {
  viewerId = id;
  sdk ??= loadAnalytics(config);
  void sdk.catch(() => {});
}

async function loadAnalytics(config: { key: string; host: string }) {
  if ("prerendering" in document && document.prerendering) {
    await new Promise<void>((resolve) => {
      document.addEventListener("prerenderingchange", () => resolve(), {
        once: true,
      });
    });
  }
  const { startAnalytics } = await import("./analytics.client");
  return startAnalytics(config);
}

export function capture(
  event: string,
  properties: Record<string, unknown> = {},
  timestamp?: Date,
) {
  if (!sdk) {
    return;
  }
  const props = { ...properties };
  if (viewerId && !props.distinct_id) {
    props.distinct_id = viewerId;
  }
  void sdk
    .then((posthog) => {
      posthog.capture(event, props, { timestamp });
    })
    .catch(() => {
      // A blocked SDK must never interrupt the action.
    });
}
