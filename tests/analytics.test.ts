import { expect, it, vi } from "vitest";
import posthog from "posthog-js";
import { startAnalytics } from "../app/analytics.client";

vi.mock("posthog-js", () => ({ default: { init: vi.fn() } }));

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
