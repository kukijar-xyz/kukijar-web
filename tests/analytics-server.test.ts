import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { composerOpened } from "../app/analytics.server";

const fetchEvent = vi.fn();
const request = new Request("https://kukijar.xyz/write?draft=private");

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("POSTHOG_KEY", "phc_test");
  vi.stubEnv("POSTHOG_HOST", "https://analytics.invalid/");
  vi.stubEnv("KUKIJAR_MOCK", "0");
  vi.stubGlobal(
    "fetch",
    fetchEvent.mockReset().mockResolvedValue(new Response(null)),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([true, false])(
  "sends the original composer event without draft contents or IDs (draft=%s)",
  (draft) => {
    composerOpened(request, "user-1", draft);

    expect(fetchEvent).toHaveBeenCalledOnce();
    const [url, options] = fetchEvent.mock.calls[0];
    expect(url).toBe("https://analytics.invalid/i/v0/e/");
    expect(JSON.parse(options.body)).toEqual({
      api_key: "phc_test",
      event: "composer_opened",
      distinct_id: "user-1",
      timestamp: expect.any(String),
      properties: { draft },
    });
  },
);

it("ignores speculative requests, mock sessions and missing project keys", () => {
  composerOpened(
    new Request(request, { headers: { "Sec-Purpose": "prefetch" } }),
    "user-1",
    false,
  );
  vi.stubEnv("KUKIJAR_MOCK", "1");
  composerOpened(request, "user-1", true);
  vi.stubEnv("KUKIJAR_MOCK", "0");
  vi.stubEnv("POSTHOG_KEY", "");
  composerOpened(request, "user-1", true);
  expect(fetchEvent).not.toHaveBeenCalled();
});
