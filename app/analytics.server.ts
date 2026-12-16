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
