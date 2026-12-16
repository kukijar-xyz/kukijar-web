import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { composerOpened } from "../app/analytics.server";

const capture = vi.fn();
vi.mock("posthog-node", () => ({
  PostHog: class {
    capture = capture;
    shutdown = vi.fn();
  },
}));

const request = new Request("https://kukijar.xyz/write?draft=private");

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("POSTHOG_KEY", "phc_test");
  vi.stubEnv("POSTHOG_HOST", "https://analytics.invalid/");
  vi.stubEnv("KUKIJAR_MOCK", "0");
  capture.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

it.each([true, false])(
  "sends the original composer event without draft contents or IDs (draft=%s)",
  (draft) => {
    composerOpened(request, "user-1", draft);

    expect(capture).toHaveBeenCalledOnce();
    expect(capture).toHaveBeenCalledWith({
      event: "composer_opened",
      distinctId: "user-1",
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
  expect(capture).not.toHaveBeenCalled();
});
