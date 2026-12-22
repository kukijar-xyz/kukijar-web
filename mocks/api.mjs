import { Buffer } from "node:buffer";
import { createDemo } from "./demo.mjs";
import { setTimeout } from "node:timers/promises";
import { URL } from "node:url";
import { createServer } from "node:http";
import { ulid } from "ulid";

const person = {
    id: "user-ada",
    handle: "ada",
    name: "Ada Lovelace",
    color: "violet",
    photo_url: null,
};

const author = {
    id: "user-tom",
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

const demo = process.env.KUKIJAR_MOCK === "1";

let theme = "system";

const seen = [];

const drafts = new Map();

const handleDemo = createDemo({
    person,
    author,
    track,
    post,
    drafts: demo ? drafts : new Map(),
});

async function handleRequest(req, res) {
    const u = new URL(req.url, "http://127.0.0.1:9198");
    const path = u.pathname;
    const parts = [];

    for await (const c of req) {
        parts.push(c);
    }

    const bytes = Buffer.concat(parts);
    const raw = bytes.toString("utf8");

    const signed = [
        "Bearer fixture-session",
        "Bearer fixture-onboarding",
        "Bearer fixture-dark-session",
        "Bearer fixture-probation",
    ].includes(req.headers.authorization || "");

    const json = (body, status = 200) => {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(body));
    };

    if (path === "/healthz") {
        res.end("ok");

        return;
    }

    if (!demo && path === "/__requests") {
        json(seen);

        return;
    }

    if (demo) {
        const delay = Math.min(10000, Math.max(0, Number(process.env.MOCK_DELAY_MS) || 0));

        if (delay) {
            await setTimeout(delay);
        }

        if (process.env.MOCK_FAIL_WRITES === "1" && req.method !== "GET") {
            json(
                {
                    error: {
                        code: "unavailable",
                        message: "Mock API: writes are disabled to test error feedback.",
                    },
                },
                503,
            );

            return;
        }
    }

    if (!demo) {
        seen.push({
            path,
            method: req.method,
            timezone: req.headers["x-timezone"],
            authorization: req.headers.authorization,
            body: raw,
        });
    }

    if (
        (demo ||
            (req.method === "GET" && path.startsWith("/api/v1/reads/")) ||
            path.includes("/comments")) &&
        (await handleDemo({ req, res, path, url: u, raw, bytes, json, signed }))
    ) {
        return;
    }

    if (path === "/api/v1/me") {
        if (req.method === "GET" && req.headers.authorization === "Bearer fixture-onboarding") {
            json(
                {
                    error: {
                        code: "onboarding_required",
                        message: "Pick a handle first.",
                    },
                    provider: "apple",
                    suggested_name: "Amira Haddad",
                },
                403,
            );

            return;
        }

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
            bio: person.bio ?? "Learning in public.",
            theme: req.headers.authorization === "Bearer fixture-dark-session" ? "dark" : theme,
            unread: true,
            provider: "github",
            standing: {
                trust: "Steady",
                posts_left: 3,
                posts_limit: 3,
                invites_left: 2,
                probation:
                    req.headers.authorization === "Bearer fixture-probation"
                        ? { people: 3, posts: 2, folded: false, days_left: 4 }
                        : null,
            },
            notification_settings: {
                reactions: true,
                follows: true,
                new_tracks: true,
                book_clubs: true,
            },
            tracks: person.tracks ?? [{ id: track.id, title: track.title }],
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

    if (["/api/v1/feed", "/api/v1/feed/public", "/api/v1/me/saved"].includes(path)) {
        if (u.searchParams.get("cursor") === "older") {
            json({ items: [{ ...post, id: "post-older", title: "An older kuki" }] });

            return;
        }

        json({
            // Only the guest feed has a second page, so signed-in tests see one post.
            next: path === "/api/v1/feed/public" ? "older" : undefined,
            items: [post],
            following: [{ ...track, owner: author }],
            prompts:
                path === "/api/v1/feed"
                    ? [
                          {
                              owner: { id: "user-orkan", name: "Orkan" },
                              track: { id: "cuda", title: "Profiling CUDA kernels" },
                          },
                      ]
                    : [],
        });

        return;
    }

    if (path === "/api/v1/explore") {
        json({
            sort: u.searchParams.get("sort") || "consistent",
            topic:
                u.searchParams.get("topic") === "math"
                    ? { name: "Mathematics", slug: "math" }
                    : null,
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
            indexable: p === author,
            is_me: p === person && signed,
            tracks: [{ ...track, latest_html: post.html }],
            follow: { all: false, tracks: [] },
        });

        return;
    }

    if (path.match(/^\/api\/v1\/users\/[^/]+\/tracks\/[^/]+$/)) {
        const empty = path.endsWith("/operating-systems");
        let current = track;
        let items = [post];

        if (empty) {
            current = {
                ...track,
                slug: "operating-systems",
                title: "Operating Systems",
                description: "Learning internals of operating systems",
                topics: [
                    "Operating systems",
                    "File systems and storage internals",
                    "Computer architecture",
                ],
            };

            items = [];
        }

        json({
            indexable: !path.includes("/ada/"),
            track: current,
            owner: path.includes("/ada/") ? person : author,
            is_owner: signed && path.includes("/ada/"),
            following: signed,
            followers: signed && path.includes("/ada/") ? 2 : null,
            items,
        });

        return;
    }

    if (path === "/api/v1/users/tom/tracks/learning-topology/roadmap") {
        json({
            version: 1,
            steps: [
                {
                    id: "proof",
                    title: "Write a proof",
                    body_html: "<p>Start with a circle.</p>",
                    kukis: [post],
                },
            ],
        });

        return;
    }

    if (path === "/api/v1/posts/blocks") {
        json({
            ...post,
            id: "blocks",
            indexable: false,
            share_url: "/p/blocks",
            chunks: [
                {
                    position: 1,
                    html: '<div class="code" data-lang="python"><pre tabindex="0" class="chroma"><code>value = <span class="mi">42</span></code></pre></div><div class="code" data-lang="diff"><pre class="chroma"><code><span class="gu">@@ -1 +1 @@</span>\n<span class="gd">-return oldName</span>\n<span class="gi">+return name</span></code></pre></div>',
                },
                {
                    position: 2,
                    html: '<div class="code" data-lang="mermaid"><pre class="chroma"><code>graph LR; A--&gt;B;</code></pre></div>',
                },
                {
                    position: 3,
                    html: '<div class="code" data-lang="mermaid"><pre class="chroma"><code>invalid diagram</code></pre></div>',
                },
            ],
        });

        return;
    }

    if (path === "/api/v1/users/tom/tracks/learning-topology/rss.xml") {
        res.setHeader("content-type", "application/rss+xml");
        res.end('<rss version="2.0"><channel><title>Learning topology</title></channel></rss>');

        return;
    }

    if (
        path === "/api/v1/posts/post-1" ||
        path === "/api/v1/posts/legacy-id" ||
        path === "/api/v1/posts/a-circle-post-1"
    ) {
        json({
            ...post,
            // Like the live API: a kuki can live at a slug that isn't its id.
            ...(path.endsWith("/a-circle-post-1") && {
                share_url: "http://127.0.0.1:5178/p/a-circle-post-1",
            }),
            number: 1,
            indexable: true,
            own: signed,
            reactors: signed
                ? {
                      total: 2,
                      counts: { sweet: 1, insight: 1, slop: 1 },
                      people: [
                          { ...author, kind: "sweet" },
                          {
                              id: "user-mina",
                              name: "Mina Park",
                              handle: "mina",
                              kind: "insight",
                          },
                      ],
                  }
                : undefined,
            step_id: null,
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
        if (u.searchParams.get("cursor") === "older") {
            json({
                items: [
                    {
                        id: "older-invite",
                        kind: "invite_accepted",
                        actors: [author],
                        at: "2026-10-01T12:00:00Z",
                    },
                ],
            });

            return;
        }

        json({
            next: "older",
            items: [
                {
                    id: "trust",
                    kind: "trust_level",
                    at: "2026-12-15T12:00:00Z",
                    post_id: post.id,
                    post_html:
                        "<p>A very long kuki excerpt about how batch size and latency fight each other and what to try next.</p>",
                    trust: {
                        level: 2,
                        why: "fold",
                        until: "2027-03-11T00:00:00Z",
                        up: false,
                    },
                },
            ],
            settings: { reactions: true, follows: true, new_tracks: true, book_clubs: true },
        });

        return;
    }

    if (path === "/api/v1/invites/example") {
        json({
            code: "example",
            inviter: { ...author, photo_url: "/static/img/kuki.svg" },
            expires_at: "2027-01-02T12:00:00Z",
            note: "Come read together.",
            state: "valid",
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
            if (!draft) {
                json({ error: { code: "not_found", message: "Draft not found." } }, 404);

                return;
            }

            if (body.base_revision !== draft.revision) {
                json({ error: { code: "conflict", message: "Draft changed elsewhere." } }, 409);

                return;
            }

            const revision = draft.revision + 1;

            drafts.set(id, {
                ...body,
                id,
                revision,
                status: "editing",
                updated_at: new Date().toISOString(),
            });

            json({ revision });

            return;
        }

        if (req.method === "POST" && draftMatch[2]) {
            if (!draft || body.revision !== draft.revision) {
                json({ error: { code: "conflict", message: "Save before posting." } }, 409);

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

    if (path === "/api/v1/drafts" && req.method === "POST" && signed) {
        const id = ulid();
        const body = JSON.parse(raw || "{}");

        drafts.set(id, {
            ...body,
            id,
            revision: 1,
            status: "editing",
            updated_at: new Date().toISOString(),
        });

        json({ id, revision: 1 }, 201);

        return;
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
        const filter = u.searchParams.get("type");
        const match = u.searchParams.get("q") === "topology";

        json({
            tracks:
                match && (!filter || filter === "tracks")
                    ? [{ ...track, owner: author, posts: 1 }]
                    : [],
            kukis:
                match && (!filter || filter === "kukis")
                    ? [
                          {
                              ...post,
                              html: "<p>A <strong>topology</strong> &amp; its open sets.</p>",
                              position: 3,
                          },
                      ]
                    : [],
            suggest: [{ name: "topology", slug: "topology" }],
        });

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

        if (demo) {
            json(
                {
                    error: {
                        code: "unavailable",
                        message: `Mock API does not implement ${req.method} ${path} yet.`,
                    },
                },
                501,
            );

            return;
        }

        json({ revision: 1, saved_at: "2026-12-15T12:00:00Z" });

        return;
    }

    json({ error: { code: "not_found", message: "Not found." } }, 404);
}

createServer((req, res) => {
    handleRequest(req, res).catch((error) => {
        if (res.headersSent) {
            res.destroy();

            return;
        }

        const invalid = error instanceof SyntaxError || error instanceof TypeError;

        if (!invalid) {
            console.error(error);
        }

        res.writeHead(invalid ? 400 : 500, { "content-type": "application/json" });

        res.end(
            JSON.stringify({
                error: {
                    message: invalid ? "Invalid mock request." : "Mock server error.",
                },
            }),
        );
    });
}).listen(Number(process.env.MOCK_API_PORT || 9198), "127.0.0.1");
