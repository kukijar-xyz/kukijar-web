import { authorHeaders, clubId, personId } from "../app/api/event-context";
import { RouterContextProvider } from "react-router";
import { loader as search } from "../app/routes/search";
import { loader as notices } from "../app/routes/notifications";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { recordMutation } from "../app/mutation-events.server";
import { action as open } from "../app/routes/post-open";
import { loader as proxy } from "../app/routes/api";

const origin = "https://kukijar.xyz";
const headers = { cookie: "kk_at=session", origin };
const events: {
  event: string;
  distinctId: string;
  properties: Record<string, unknown>;
}[] = [];
vi.mock("posthog-node", () => ({
  PostHog: class {
    capture(event: (typeof events)[number]) {
      events.push(event);
    }
    shutdown = vi.fn();
  },
}));

const me = {
  id: "ada",
  handle: "ada",
  provider: "github",
  standing: { trust: "Steady", posts_limit: 3 },
};

beforeEach(() => {
  events.length = 0;
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("APP_URL", origin);
  vi.stubEnv("KUKIJAR_MOCK", "0");
  vi.stubEnv("POSTHOG_KEY", "phc_test");
  vi.stubEnv("POSTHOG_HOST", "https://analytics.invalid");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: Request | string) => {
      if (typeof input === "string") {
        return Response.json({ saved: true });
      }
      const url = new URL(input.url);
      if (url.pathname === "/api/v1/search") {
        return Response.json({
          tracks: [{}],
          kukis: [{}],
          people: [{}],
          topics: [{}],
          suggest: [{}],
        });
      }
      if (url.pathname === "/api/v1/notifications") {
        return Response.json({
          items: [
            {
              kind: "probation_ended",
              at: "2026-12-12T12:00:00Z",
              new: !url.searchParams.has("cursor"),
            },
          ],
        });
      }
      if (input.url.endsWith("/me")) {
        return Response.json(me);
      }
      if (input.url.endsWith("/drafts/d1")) {
        return Response.json({
          track_id: "t1",
          content: {
            title: "private",
            chunks: [
              {
                blocks: [
                  { type: "code", code: "private" },
                  { type: "picture" },
                  { type: "diagram" },
                  { type: "formula" },
                ],
              },
            ],
          },
        });
      }
      throw Error("Unexpected request");
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function mutation(
  route: string,
  body: unknown = {},
  status = 200,
  extraHeaders: Record<string, string> = {},
) {
  const [method, path] = route.split(" ");
  const request = new Request(origin + "/api/v1" + path, {
    method,
    headers: { ...headers, ...extraHeaders },
  });
  let response: Response;
  if (status === 204) {
    response = new Response(null, { status });
  } else {
    response = Response.json(body, { status });
  }
  return recordMutation(request, response);
}

it("publishes the confirmed post ID and block flags without draft contents", async () => {
  await mutation("POST /drafts/d1/post", { id: "p1", kukis_count: 14 }, 201, {
    "X-Club-Track": "true",
  });
  expect(events).toMatchObject([
    {
      event: "kuki_posted",
      distinctId: "ada",
      properties: {
        kuki_id: "p1",
        track_id: "t1",
        club: true,
        $set: { kukis_count: 14 },
        chunk_count: 1,
        has_code: true,
        has_image: true,
        has_math: true,
        has_diagram: true,
      },
    },
  ]);
  expect(JSON.stringify(events)).not.toContain("private");
});

it("keeps proxy responses readable and records the signed-in actor", async () => {
  const response = await proxy({
    request: new Request(origin + "/api/v1/posts/p1/save", {
      method: "PUT",
      headers,
    }),
  });
  expect(await response.json()).toEqual({ saved: true });
  await vi.waitFor(() =>
    expect(events).toMatchObject([
      {
        event: "kuki_saved",
        distinctId: "ada",
        properties: { kuki_id: "p1" },
      },
    ]),
  );
});

it("records a limit only for publishing and ignores other failed or unrelated operations", async () => {
  await mutation("POST /drafts/d1/post", {}, 429);
  await mutation("POST /drafts/d1/post", {}, 409);
  await mutation("PUT /posts/p1/reaction", {}, 429);
  await mutation("PUT /posts/p1/save", {}, 403);
  await mutation("DELETE /posts/p1/save");
  await mutation("POST /follow-prompts/t1", {}, 204);
  await mutation("POST /reads/book/requests/u2/decline", {}, 204);
  await mutation("GET /posts/p1");
  expect(events).toMatchObject([
    { event: "rate_limited", properties: { limit: 3 } },
  ]);
});

it("counts slop as a reaction and a flag, never forwarding the reason", async () => {
  await mutation("PUT /posts/p1/reaction", { mine: "slop", reason: "private" });
  await mutation("DELETE /posts/p1/reaction");
  await mutation("PUT /posts/p1/reaction", { mine: "sweet" });
  expect(events.map((e) => e.event)).toEqual([
    "reaction_added",
    "slop_flagged",
    "reaction_removed",
    "reaction_added",
  ]);
  expect(events[0].properties).toEqual({
    kuki_id: "p1",
    kind: "slop",
    reactor_trust_bucket: "Steady",
  });
  expect(JSON.stringify(events)).not.toContain("private");
});

it("tracks onboarding, invitations and tracks without leaking invite codes or notes", async () => {
  await mutation("POST /me", me, 201);
  await mutation("POST /tracks", { id: "t1", topics: ["math"] }, 201);
  await mutation("POST /invites", { note: "private" }, 201);
  await mutation("POST /invites/private/accept", {}, 204, {
    "X-Inviter-ID": "u3",
  });
  expect(events).toMatchObject([
    {
      event: "signed_up",
      distinctId: "ada",
      properties: { provider: "github", $set: { handle: "ada" } },
    },
    {
      event: "track_created",
      properties: { track_id: "t1", topics: ["math"] },
    },
    { event: "invite_created", properties: { has_note: true } },
    {
      event: "invite_accepted",
      properties: {
        inviter_id: "u3",
        $set: { probation: false, inviter_id: "u3" },
      },
    },
  ]);
  expect(JSON.stringify(events)).not.toContain("private");
});

it("distinguishes new follows and changes", async () => {
  await mutation("PUT /users/tom/follows", { all: true }, 200, {
    "X-Was-Following": "false",
  });
  await mutation("PUT /users/tom/follows", { tracks: ["t1"] }, 200, {
    "X-Was-Following": "true",
  });
  await mutation("PUT /tracks/t1/follow");
  await mutation("DELETE /tracks/t1/follow");
  await mutation("POST /follow-prompts/t1", {}, 204, {
    "X-Adding-Track": "true",
  });
  expect(events.map((e) => e.event)).toEqual([
    "follow_created",
    "follow_changed",
    "follow_created",
    "follow_changed",
    "follow_changed",
  ]);
});

it("attributes club membership to the affected reader", async () => {
  await mutation(
    "POST /reads",
    { id: "club1", slug: "book", chapters: 4, pace_days: 7 },
    201,
  );
  await mutation("POST /reads/book/requests", {}, 204);
  await mutation("POST /reads/book/requests/u2/approve", {}, 204);
  await mutation("DELETE /reads/book/members/u2", {}, 204);
  await mutation("POST /reads/book/leave", {}, 204);
  await mutation("POST /reads/book/end", {}, 204);
  expect(events).toMatchObject([
    {
      event: "read_started",
      properties: { club_id: "club1", chapters: 4, pace_days: 7 },
    },
    { event: "read_join_requested", distinctId: "ada" },
    { event: "read_joined", distinctId: "u2" },
    { event: "read_left", distinctId: "u2", properties: { removed: true } },
    { event: "read_left", distinctId: "ada", properties: { removed: false } },
    { event: "read_ended", properties: { early: true } },
  ]);
});

it("uses a daily anonymous ID for guest opens and checks origin", async () => {
  const request = (origin: string, cookie = "") =>
    new Request("https://kukijar.xyz/p/p1/open", {
      method: "POST",
      headers: {
        origin,
        cookie,
        "X-Track-ID": "t1",
        "X-Author-ID": "u3",
        "User-Agent": "private",
        "X-Forwarded-For": "192.0.2.1",
      },
    });
  const params = { id: "p1" };
  await expect(
    open({ request: request("https://elsewhere.invalid"), params }),
  ).rejects.toMatchObject({ status: 403 });
  await open({ request: request(origin), params });
  await open({ request: request(origin, headers.cookie), params });
  expect(events).toMatchObject([
    {
      event: "kuki_opened",
      distinctId: expect.stringMatching(/^visitor_/),
      properties: {
        kuki_id: "p1",
        track_id: "t1",
        author_id: "u3",
        $process_person_profile: false,
      },
    },
    { event: "kuki_opened", distinctId: "ada" },
  ]);
  expect(JSON.stringify(events)).not.toContain("192.0.2.1");
});

function pageArgs(path: string) {
  const url = new URL(path, origin);
  return {
    url,
    request: new Request(url, { headers }),
    params: {},
    context: new RouterContextProvider(),
    pattern: url.pathname,
  };
}

it("counts search results without search text or suggested topics", async () => {
  await search(pageArgs("/search?q=private"));
  await search(pageArgs("/search?q="));
  expect(events).toMatchObject([
    { event: "search_performed", properties: { kind: "", result_count: 4 } },
  ]);
  expect(JSON.stringify(events)).not.toContain("private");
});

it("ignores previously seen probation notices", async () => {
  await notices(pageArgs("/notifications"));
  await notices(pageArgs("/notifications?cursor=earlier"));
  expect(events).toMatchObject([
    {
      event: "probation_ended",
      timestamp: new Date("2026-12-12T12:00:00Z"),
      distinctId: "ada",
      properties: { $set: { probation: false } },
    },
  ]);
});

it("keeps IDs distinct from public names on confirmed actions", async () => {
  const author = { id: "u1", handle: "tom" };
  const club = { club_id: "c1", slug: "book" };
  const headers = authorHeaders(author);
  await mutation("PUT /posts/p1/save", { saved: true }, 200, headers);
  await mutation("PUT /posts/p1/reaction", { mine: "sweet" }, 200, headers);
  await mutation("PUT /tracks/t1/follow", { following: true }, 200, headers);
  await mutation("POST /reads/book/requests/u2/approve", {}, 204, {
    "X-Club-ID": clubId(club)!,
  });
  expect(
    events
      .slice(0, 3)
      .every(
        (e) =>
          e.properties.author_id === "u1" &&
          e.properties.author_handle === "tom",
      ),
  ).toBe(true);
  expect(events[3]).toMatchObject({
    distinctId: "u2",
    properties: { club_id: "c1", club_slug: "book" },
  });
  expect(personId({ handle: "tom" })).toBeUndefined();
  expect(clubId({ slug: "book" })).toBeUndefined();
});
