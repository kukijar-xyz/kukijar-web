import { PostHog } from "posthog-node";

const key = import.meta.env.VITE_POSTHOG_KEY?.trim();

// Start at server start, so the SDK also records uncaught exceptions and unhandled rejections.
// flushAt 1: send each error at once, so a crash or restart does not lose it.
const posthog =
    import.meta.env.PROD && key
        ? new PostHog(key, {
              host: import.meta.env.VITE_POSTHOG_HOST,
              flushAt: 1,
              enableExceptionAutocapture: true,
          })
        : undefined;

// Log an error that the server hides from React Router, and send it to PostHog.
export function reportServerError(error: unknown, request?: Request) {
    if (request?.signal.aborted) {
        return;
    }

    console.error(error);

    posthog?.captureException(error, {
        properties: {
            $current_url: request?.url,
            method: request?.method,
            source: "server",
        },
    });
}
