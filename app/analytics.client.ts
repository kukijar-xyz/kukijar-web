import posthog from "posthog-js";

export function startAnalytics(key: string) {
  posthog.init(key, {
    api_host:
      import.meta.env.VITE_POSTHOG_HOST?.trim().replace(/\/+$/, "") ||
      "https://eu.i.posthog.com",
    defaults: "2026-08-30",
    capture_pageview: "history_change",
    capture_exceptions: true,
    disable_session_recording: true,
    disable_surveys: true,
    mask_all_text: true,
    mask_all_element_attributes: true,
    person_profiles: "never",
    save_referrer: false,
    store_google: false,
    before_send(event) {
      if (!event) {
        return null;
      }

      const properties = event.properties;
      if (
        !event.event.startsWith("$") &&
        properties.$set &&
        properties.distinct_id
      ) {
        properties.$process_person_profile = true;
      }
      for (const key of [
        "$current_url",
        "$pathname",
        "$referrer",
        "$prev_pageview_pathname",
        "$entry_current_url",
        "$entry_pathname",
      ]) {
        const value = properties[key];
        if (typeof value === "string") {
          properties[key] = value
            .split(/[?#]/)[0]
            .replace(/\/invite\/[^/]+/, "/invite");
        }
      }

      return event;
    },
  });
  return posthog;
}
