import { Buffer } from "node:buffer";
import { ulid } from "ulid";

// Stateful local examples, separate from the deterministic browser-test responses.
export function createDemo({ person, author, track, post, drafts }) {
  const tracks = [track];
  const roadmap = {
    version: 1,
    club: false,
    steps: [
      {
        id: "step-1",
        position: 1,
        title: "Understand continuous maps",
        body_md: "Start with **one example** and explain it in your own words.",
        body_html:
          "<p>Start with <strong>one example</strong> and explain it in your own words.</p>",
        checked_at: null,
        kukis: [post],
      },
      {
        id: "step-2",
        position: 2,
        title: "Explore connected spaces",
        body_md: "",
        body_html: "",
        checked_at: null,
        kukis: [],
      },
    ],
  };
  const initialContent = {
    v: 1,
    title: "What makes a map continuous?",
    chunks: [
      {
        id: "chunk-demo",
        blocks: [
          {
            type: "text",
            md: "A continuous map can stretch a shape without tearing it. **Try drawing one.**",
          },
        ],
      },
    ],
  };
  drafts.set(ulid(), {
    id: "",
    track_id: track.id,
    content: initialContent,
    revision: 1,
    status: "editing",
  });
  for (const [id, draft] of drafts) {
    draft.id = id;
  }
  const posts = new Map([
    [
      post.id,
      {
        ...post,
        author: person,
        own: true,
        step_id: "step-1",
        chunks: [
          { position: 1, html: post.html, content: initialContent.chunks[0] },
        ],
      },
    ],
  ]);
  const read = {
    slug: "thinking-in-systems",
    title: "Thinking in Systems",
    authors: "Donella H. Meadows",
    starts_on: "2026-12-01",
    ends_on: "2027-02-01",
    pace_days: 7,
    cap: 8,
    members: 3,
    current: 1,
    chapters: 1,
    state: "host",
    host: person,
    track,
    question: "What would you like to understand?",
    chapter_list: [
      {
        id: "chapter-1",
        n: 1,
        title: "The Basics",
        opens_on: "2026-12-01",
        open: true,
        kukis: 1,
        readers: 3,
      },
    ],
    people: [{ ...person, user_id: person.id, track, host: true }],
    requests: [],
  };
  const invites = [];
  const images = new Map();
  let following = true;
  const escape = (text = "") =>
    text.replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  return async ({ req, res, path, url, raw, bytes, json, signed }) => {
    const method = req.method;
    const body =
      raw && req.headers["content-type"]?.includes("application/json")
        ? JSON.parse(raw)
        : {};
    if (path.startsWith("/media/demo/")) {
      const image = images.get(path.split("/").pop());
      if (!image) {
        json({ error: { message: "Picture not found" } }, 404);
        return true;
      }
      res.writeHead(200, {
        "content-type": image.type,
        "cache-control": "no-store",
      });
      res.end(image.bytes);
      return true;
    }
    if (path === "/api/v1/images" && method === "POST" && signed) {
      const form = await new Request("http://127.0.0.1/upload", {
        method: "POST",
        headers: { "content-type": req.headers["content-type"] },
        body: bytes,
      }).formData();
      const file = form.get("image");
      if (!file || typeof file === "string") {
        json({ error: { message: "Choose a picture." } }, 422);
        return true;
      }
      const id = ulid();
      images.set(id, {
        type: file.type,
        bytes: Buffer.from(await file.arrayBuffer()),
      });
      json({ id, url: `http://127.0.0.1:5173/media/demo/${id}` }, 201);
      return true;
    }
    if (method !== "GET" && !signed) {
      return false;
    }
    if (path === "/api/v1/me/following") {
      json({ tracks: following ? [{ ...track, owner: author }] : [] });
      return true;
    }
    if (path === "/api/v1/tracks/track-1/follow") {
      following = method === "PUT";
      json({});
      return true;
    }
    if (path === "/api/v1/users/ada") {
      json({
        ...person,
        bio: person.bio || "Learning in public.",
        is_me: signed,
        tracks,
        follow: { all: false, tracks: [] },
      });
      return true;
    }
    if (
      ["/api/v1/feed", "/api/v1/feed/public", "/api/v1/me/saved"].includes(path)
    ) {
      json({
        items: [...posts.values()].filter(
          (p) => !p.deleted && (path !== "/api/v1/me/saved" || p.saved),
        ),
        following: [{ ...track, owner: author }],
        prompts: [],
      });
      return true;
    }
    const postMatch = path.match(
      /^\/api\/v1\/posts\/([^/]+)(?:\/(save|reaction|restore))?$/,
    );
    if (postMatch && posts.has(postMatch[1])) {
      const item = posts.get(postMatch[1]);
      if (postMatch[2] === "save") {
        item.saved = method === "PUT";
      }
      if (postMatch[2] === "reaction") {
        item.reactions.mine = method === "DELETE" ? null : body.kind;
      }
      if (postMatch[2] === "restore") {
        item.deleted = false;
      }
      if (method === "DELETE" && !postMatch[2]) {
        item.deleted = true;
      }
      json(item);
      return true;
    }
    const draftMatch = path.match(
      /^\/api\/v1\/drafts\/([^/]+)(?:\/(post|discard|restore))?$/,
    );
    if (draftMatch) {
      const id = draftMatch[1];
      const draft = drafts.get(id);
      if (draft?.status === "discarded") {
        json(
          { error: { code: "gone", message: "This draft was discarded." } },
          410,
        );
        return true;
      }
      if (method === "DELETE" && draft) {
        draft.status = "trashed";
        json({});
        return true;
      }
      if (draftMatch[2] === "restore" && draft) {
        draft.status = "editing";
        json({});
        return true;
      }
      if (draftMatch[2] === "discard") {
        drafts.set(id, { ...draft, status: "discarded" });
        json({});
        return true;
      }
      if (method === "GET" && draft?.status === "trashed") {
        json(
          { error: { code: "not_found", message: "Draft is in the trash." } },
          404,
        );
        return true;
      }
      if (
        draftMatch[2] === "post" &&
        draft &&
        body.revision === draft.revision
      ) {
        const postId = ulid();
        const chunks = draft.content.chunks.map((chunk, index) => ({
          position: index + 1,
          content: chunk,
          html: chunk.blocks
            .map(
              (block) =>
                `<p>${escape(block.md || block.text || block.tex || "Picture")}</p>`,
            )
            .join(""),
        }));
        const item = {
          ...post,
          id: postId,
          author: person,
          own: true,
          title: draft.content.title,
          track: tracks.find((t) => t.id === draft.track_id) || track,
          chunks,
          html: chunks[0]?.html || "",
          created_at: new Date().toISOString(),
          saved: false,
        };
        posts.set(postId, item);
        Object.assign(draft, { status: "posted", post_id: postId });
        json({ id: postId }, 201);
        return true;
      }
    }
    if (path === "/api/v1/tracks" && method === "POST") {
      const item = { ...body, id: ulid(), status: "active" };
      tracks.push(item);
      json(item, 201);
      return true;
    }
    const trackMatch = path.match(
      /^\/api\/v1\/tracks\/([^/]+)(?:\/(roadmap|steps|status|followers))?$/,
    );
    if (trackMatch) {
      const item = tracks.find((t) => t.id === trackMatch[1]);
      if (item && !trackMatch[2] && method === "PUT") {
        Object.assign(item, body);
        json(item);
        return true;
      }
      if (trackMatch[2] === "status" && item) {
        item.status = body.status;
        json(item);
        return true;
      }
      if (trackMatch[2] === "steps") {
        json({ club: false, selected: "step-1", steps: roadmap.steps });
        return true;
      }
      if (trackMatch[2] === "roadmap") {
        if (method === "PUT") {
          Object.assign(roadmap, body, { version: roadmap.version + 1 });
        }
        json(roadmap);
        return true;
      }
      if (trackMatch[2] === "followers") {
        json({ followers: [author] });
        return true;
      }
    }
    if (/^\/api\/v1\/users\/[^/]+\/tracks\/[^/]+\/roadmap$/.test(path)) {
      json(roadmap);
      return true;
    }
    if (/^\/api\/v1\/users\/ada\/tracks\/[^/]+$/.test(path)) {
      const item = tracks.find((t) => t.slug === path.split("/").pop());
      if (item) {
        json({
          track: item,
          owner: person,
          is_owner: signed,
          following: false,
          items: [...posts.values()].filter(
            (p) => !p.deleted && p.track.id === item.id,
          ),
        });
        return true;
      }
    }
    if (path === "/api/v1/reads") {
      if (method === "GET") {
        json({ soon: [], underway: [read] });
      } else {
        json(
          {
            error: {
              code: "invalid",
              message:
                "Creating a read is not mocked yet; open the sample read instead.",
            },
          },
          422,
        );
      }
      return true;
    }
    if (path === "/api/v1/reads/thinking-in-systems") {
      json(read);
      return true;
    }
    if (path === "/api/v1/reads/thinking-in-systems/chapters/1") {
      json({
        read,
        chapter: read.chapter_list[0],
        items: [...posts.values()],
        step_id: "step-1",
      });
      return true;
    }
    if (path === "/api/v1/me/slop-reasons") {
      json({ posts: [] });
      return true;
    }
    if (path === "/api/v1/notifications" && method === "GET") {
      json({
        items: [
          {
            id: "notice-1",
            kind: "reaction",
            actors: [author],
            post_id: post.id,
            post_html: post.html,
            track,
            reactions: post.reactions,
            at: new Date().toISOString(),
          },
        ],
        settings: { reactions: true, follows: true, new_tracks: true },
      });
      return true;
    }
    if (path === "/api/v1/search") {
      const q = (url.searchParams.get("q") || "").toLowerCase();
      json({
        tracks: tracks
          .filter((t) => t.title.toLowerCase().includes(q))
          .map((t) => ({ ...t, owner: person })),
        people: [person, author].filter((p) =>
          p.name.toLowerCase().includes(q),
        ),
        topics: [],
        kukis: [],
        suggest: [],
      });
      return true;
    }
    if (/^\/api\/v1\/(slugs|handles)\//.test(path)) {
      json({ available: true });
      return true;
    }
    if (path === "/api/v1/invites") {
      if (method === "POST") {
        const code = ulid();
        const item = {
          ...body,
          code,
          url: `http://127.0.0.1:5173/invite/${code}`,
          created_at: new Date().toISOString(),
        };
        invites.push(item);
        json(item, 201);
      } else {
        json({ left: 2, probation: false, invites });
      }
      return true;
    }
    return false;
  };
}
