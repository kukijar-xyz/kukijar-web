import { posthogConfig } from "../app/analytics.server";
import { authorProperties, clubId } from "../app/api/event-context";
import { expect, it, vi } from "vitest";
import posthog from "posthog-js";
import { startAnalytics } from "../app/analytics.client";

vi.mock("posthog-js", () => ({ default: { init: vi.fn(), capture: vi.fn() } }));

it("tracks client navigation without recording sessions or sending invite links and queries", () => {
  startAnalytics({ key: "phc_test", host: "https://eu.i.posthog.com" });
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

it("queues early events and keeps each action attributed to its original user", async () => {
  vi.stubGlobal("document", {});
  try {
    const { initAnalytics, capture } = await import("../app/analytics");
    const config = { key: "phc_test", host: "https://analytics.invalid" };
    capture("composer_opened");
    initAnalytics(config, "ada");
    capture("kuki_posted", { kuki_id: "p1" });
    capture("read_joined", { distinct_id: "reader" });
    initAnalytics(config);
    capture("kuki_opened", { kuki_id: "p2" });
    await vi.waitFor(() => expect(posthog.capture).toHaveBeenCalledTimes(3));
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
    vi.unstubAllGlobals();
  }
});

it("disables analytics in development, the demo, and production without a project key", () => {
  try {
    vi.stubEnv("POSTHOG_KEY", "phc_test");
    vi.stubEnv("KUKIJAR_MOCK", "0");
    vi.stubEnv("NODE_ENV", "development");
    expect(posthogConfig()).toBeNull();
    vi.stubEnv("NODE_ENV", "production");
    expect(posthogConfig()?.key).toBe("phc_test");
    vi.stubEnv("KUKIJAR_MOCK", "1");
    expect(posthogConfig()).toBeNull();
    vi.stubEnv("KUKIJAR_MOCK", "0");
    vi.stubEnv("POSTHOG_KEY", "");
    expect(posthogConfig()).toBeNull();
  } finally {
    vi.unstubAllEnvs();
  }
});

it("uses confirmed IDs without sending private data or substituting handles and slugs", () => {
  const author = { handle: "ada", name: "Private name", user_id: "user1" };
  expect(authorProperties(author)).toEqual({
    author_id: "user1",
    author_handle: "ada",
  });
  expect(
    authorProperties(author, { author_id: "user2", reason: "Private reason" }),
  ).toEqual({
    author_id: "user2",
    author_handle: "ada",
  });
  expect(authorProperties({ handle: "ada" }).author_id).toBeUndefined();
  expect(clubId({ slug: "book" })).toBeUndefined();
  const read = { slug: "book", id: "club1" };
  expect(clubId(read)).toBe("club1");
});
