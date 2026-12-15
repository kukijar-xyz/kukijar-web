import { URL } from "node:url";
import { createServer } from "node:http";
const person = {
  id: "user-ada",
  handle: "ada",
  name: "Ada Lovelace",
  color: "violet",
  photo_url: null,
};
const author = {
  handle: "tom",
  name: "Tomás Ruiz",
  color: "teal",
  photo_url: null,
};
const track = {
  id: "track-1",
  slug: "learning-topology",
  title: "Learning topology",
  description: "A small proof, one day at a time.",
  topics: ["Mathematics"],
  status: "active",
};
const post = {
  id: "post-1",
  title: "A different way to see a circle",
  author,
  track,
  created_at: "2026-12-14T10:00:00Z",
  html: "<p>Today I learned why a continuous map can change a shape without tearing it.</p>",
  folded: false,
  saved: false,
  own: false,
  reactions: {
    top: [{ id: "insight", emoji: "💡", label: "Insightful" }],
    summary: "Mostly insightful",
    mine: null,
  },
  share_url: "http://127.0.0.1:5178/p/post-1",
};
let theme = "system";
const seen = [];
const drafts = new Map();
createServer(async (req, res) => {
  const u = new URL(req.url, "http://127.0.0.1:9198");
  const path = u.pathname;
  let raw = "";
  for await (const c of req) {
    raw += c;
  }
  const signed = [
    "Bearer fixture-session",
    "Bearer fixture-dark-session",
  ].includes(req.headers.authorization || "");
  const json = (body, status = 200) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (path === "/healthz") {
    res.end("ok");
    return;
  }
  if (path === "/__requests") {
    json(seen);
    return;
  }
  seen.push({
    path,
    method: req.method,
    timezone: req.headers["x-timezone"],
    authorization: req.headers.authorization,
    body: raw,
  });
  if (path === "/api/v1/me") {
    if (!signed) {
      json({ error: { code: "unauthorized", message: "Sign in first." } }, 401);
      return;
    }
    if (req.method === "PATCH") {
      const body = JSON.parse(raw || "{}");
      theme = body.theme || theme;
    }
    json({
      ...person,
      bio: "Learning in public.",
      theme:
        req.headers.authorization === "Bearer fixture-dark-session"
          ? "dark"
          : theme,
      unread: true,
      provider: "github",
      standing: {
        trust: "Steady",
        posts_left: 3,
        posts_limit: 3,
        invites_left: 2,
        probation: null,
      },
      notification_settings: {
        reactions: true,
        follows: true,
        new_tracks: true,
      },
    });
    return;
  }
  if (path === "/api/v1/topics") {
    json({
      topics: [{ slug: "mathematics", name: "Mathematics", learners: 14 }],
    });
    return;
  }
  if (path === "/api/v1/colors") {
    json({ colors: ["violet", "teal", "orange", "blue", "pink", "green"] });
    return;
  }
  if (path === "/api/v1/me/following") {
    json({ tracks: [{ ...track, owner: author }] });
    return;
  }
  if (
    ["/api/v1/feed", "/api/v1/feed/public", "/api/v1/me/saved"].includes(path)
  ) {
    json({
      items: [post],
      following: [{ ...track, owner: author }],
      prompts: [],
    });
    return;
  }
  if (path === "/api/v1/explore") {
    json({
      sort: u.searchParams.get("sort") || "consistent",
      topic: null,
      tracks: [
        {
          ...track,
          owner: author,
          following: signed,
          activity: {
            weeks: Array.from({ length: 12 }, (_, i) => i % 3 !== 0),
            active: 8,
          },
          latest_html: post.html,
        },
      ],
    });
    return;
  }
  if (path === "/api/v1/users/ada" || path === "/api/v1/users/tom") {
    const p = path.endsWith("ada") ? person : author;
    json({
      ...p,
      bio: "Learning in public.",
      is_me: p === person && signed,
      tracks: [{ ...track, latest_html: post.html }],
      follow: { all: false, tracks: [] },
    });
    return;
  }
  if (path.match(/^\/api\/v1\/users\/[^/]+\/tracks\/[^/]+$/)) {
    json({
      track,
      owner: author,
      is_owner: false,
      following: signed,
      followers: null,
      items: [post],
    });
    return;
  }
  if (path === "/api/v1/posts/post-1") {
    json({
      ...post,
      own: signed,
      step_id: "",
      chunks: [
        {
          position: 1,
          html: post.html,
          content: {
            id: "c1",
            blocks: [
              {
                type: "text",
                md: "Today I learned why a continuous map can change a shape without tearing it.",
              },
            ],
          },
        },
      ],
      prev: null,
      next: null,
    });
    return;
  }
  if (path === "/api/v1/notifications") {
    json({
      items: [],
      settings: { reactions: true, follows: true, new_tracks: true },
    });
    return;
  }
  if (path === "/api/v1/invites") {
    json({ left: 2, probation: false, invites: [] });
    return;
  }
  const draftMatch = path.match(/^\/api\/v1\/drafts\/([^/]+)(\/post)?$/);
  if (draftMatch && signed) {
    const id = draftMatch[1];
    const draft = drafts.get(id);
    const body = JSON.parse(raw || "{}");
    if (req.method === "PUT") {
      if (body.base_revision !== (draft?.revision || 0)) {
        json(
          { error: { code: "conflict", message: "Draft changed elsewhere." } },
          409,
        );
        return;
      }
      const revision = (draft?.revision || 0) + 1;
      drafts.set(id, { ...body, id, revision, status: "editing" });
      json({ revision });
      return;
    }
    if (req.method === "POST" && draftMatch[2]) {
      if (!draft || body.revision !== draft.revision) {
        json(
          { error: { code: "conflict", message: "Save before posting." } },
          409,
        );
        return;
      }
      drafts.set(id, { ...draft, status: "posted", post_id: "post-1" });
      json({ id: "post-1" }, 201);
      return;
    }
    if (draft) {
      json(draft);
      return;
    }
  }
  if (path === "/api/v1/drafts") {
    json({ drafts: [] });
    return;
  }
  if (path === "/api/v1/reads") {
    json({ soon: [], underway: [] });
    return;
  }
  if (path === "/api/v1/me/hosting") {
    json({ may_host: true, cap: 8 });
    return;
  }
  if (path === "/api/v1/search") {
    json({ tracks: [], topics: [], people: [], kukis: [], suggest: [] });
    return;
  }
  if (path === "/api/v1/auth/refresh") {
    json({ token: "fixture-session", onboarded: true });
    return;
  }
  if (path.includes("/steps")) {
    json({ club: false, selected: "", steps: [] });
    return;
  }
  if (req.method !== "GET") {
    if (!signed) {
      json({ error: { code: "unauthorized", message: "Sign in first." } }, 401);
      return;
    }
    json({ revision: 1, saved_at: "2026-12-15T12:00:00Z" });
    return;
  }
  json({ error: { code: "not_found", message: "Not found." } }, 404);
}).listen(9198, "127.0.0.1");
