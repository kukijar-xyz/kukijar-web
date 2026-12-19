import type { PostHog } from "posthog-js";

let sdk: Promise<PostHog> | undefined;
let viewerId: string | undefined;

export function initAnalytics(id?: string) {
    const key = import.meta.env.VITE_POSTHOG_KEY?.trim();

    if (!import.meta.env.PROD || !key) {
        return;
    }

    viewerId = id;
    sdk ??= loadAnalytics(key);
    void sdk.catch(() => {});
}

async function loadAnalytics(key: string) {
    if ("prerendering" in document && document.prerendering) {
        await new Promise<void>((resolve) => {
            document.addEventListener("prerenderingchange", () => resolve(), {
                once: true,
            });
        });
    }

    const { startAnalytics } = await import("./analytics.client");

    return startAnalytics(key);
}

export function capture(event: string, properties: Record<string, unknown> = {}, timestamp?: Date) {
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

export function captureException(error: unknown) {
    if (!sdk) {
        return;
    }

    void sdk
        .then((posthog) => {
            posthog.captureException(error, viewerId ? { distinct_id: viewerId } : undefined);
        })
        .catch(() => {
            // A blocked SDK must never interrupt the action.
        });
}
