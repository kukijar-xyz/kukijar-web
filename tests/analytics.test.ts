import { authorProperties } from "../app/api/event-context";
import { expect, it, vi } from "vitest";
import posthog from "posthog-js";
import { startAnalytics } from "../app/analytics.client";

vi.mock("posthog-js", () => ({ default: { init: vi.fn(), capture: vi.fn() } }));

it("tracks client navigation without recording sessions or sending invite links and queries", () => {
  vi.stubEnv("VITE_POSTHOG_HOST", "");
  startAnalytics("phc_test");
  vi.unstubAllEnvs();
  expect(posthog.init).toHaveBeenCalledWith(
    "phc_test",
    expect.objectContaining({
      api_host: "https://eu.i.posthog.com",
      capture_pageview: "history_change",
      capture_exceptions: true,
      disable_session_recording: true,
    }),
  );
  const options = vi.mocked(posthog.init).mock.calls[0][1]!;
  const properties = {
    $current_url: "https://kukijar.xyz/write?draft=private",
    $referrer: "https://kukijar.xyz/invite/token",
    $pathname: "/write",
  };
  expect(options.before_send).toEqual(expect.any(Function));
  if (typeof options.before_send === "function") {
    options.before_send({
      event: "$pageview",
      properties,
      uuid: "test",
      timestamp: new Date(),
    });
  }
  expect(properties).toEqual({
    $current_url: "https://kukijar.xyz/write",
    $referrer: "https://kukijar.xyz/invite",
    $pathname: "/write",
  });
});

it("skips development builds and production builds without a project key", async () => {
  const { initAnalytics, capture } = await import("../app/analytics");
  vi.stubGlobal("document", {});
  try {
    vi.stubEnv("PROD", false);
    vi.stubEnv("VITE_POSTHOG_KEY", "phc_test");
    initAnalytics();
    capture("composer_opened");
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_POSTHOG_KEY", " ");
    initAnalytics();
    capture("composer_opened");
    await vi.dynamicImportSettled();
    expect(posthog.capture).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});

it("queues early events and keeps each action attributed to its original user", async () => {
  vi.stubGlobal("document", {});
  try {
    const { initAnalytics, capture } = await import("../app/analytics");
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_POSTHOG_KEY", " phc_test ");
    vi.stubEnv("VITE_POSTHOG_HOST", "https://analytics.invalid/");
    capture("composer_opened");
    initAnalytics("ada");
    capture("kuki_posted", { kuki_id: "p1" });
    capture("read_joined", { distinct_id: "reader" });
    initAnalytics();
    capture("kuki_opened", { kuki_id: "p2" });
    await vi.waitFor(() => expect(posthog.capture).toHaveBeenCalledTimes(3));
    expect(posthog.init).toHaveBeenLastCalledWith(
      "phc_test",
      expect.objectContaining({ api_host: "https://analytics.invalid" }),
    );
    expect(
      vi
        .mocked(posthog.capture)
        .mock.calls.map(([event, props]) => [event, props]),
    ).toEqual([
      ["kuki_posted", { distinct_id: "ada", kuki_id: "p1" }],
      ["read_joined", { distinct_id: "reader" }],
      ["kuki_opened", { kuki_id: "p2" }],
    ]);
  } finally {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  }
});

it("keeps the author ID when the handle changes and excludes private profile fields", () => {
  const author = { id: "user1", handle: "ada", name: "Private name" };
  expect(authorProperties(author)).toEqual({
    author_id: "user1",
    author_handle: "ada",
  });
  expect(authorProperties({ ...author, handle: "new-handle" }).author_id).toBe(
    author.id,
  );
});
