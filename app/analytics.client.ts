import posthog from "posthog-js";

export function startAnalytics(key: string) {
    posthog.init(key, {
        api_host:
            import.meta.env.VITE_POSTHOG_HOST?.trim().replace(/\/+$/, "") ||
            "https://eu.i.posthog.com",
        defaults: "2026-08-30",
        disable_session_recording: true,
        capture_exceptions: true,
    });

    return posthog;
}
