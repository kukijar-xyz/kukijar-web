import { describe, expect, it } from "vitest";
// @ts-expect-error The mock server is a Node script, not application TypeScript.
import { createDemo } from "../mocks/demo.mjs";

function demo() {
  const drafts = new Map();
  const person = { id: "ada", handle: "ada" };
  const track = { id: "track-1", slug: "topology", title: "Topology" };
  const post = { id: "post-1", track, reactions: {}, html: "<p>Example</p>" };
  const handler = createDemo({ person, author: person, track, post, drafts });

  return {
    drafts,
    call: async (method: string, path: string, body = {}) => {
      let response:
        { body: Record<string, unknown>; status: number } | undefined;
      const handled = await handler({
        req: { method, headers: { "content-type": "application/json" } },
        path,
        url: new URL(path, "http://localhost"),
        raw: JSON.stringify(body),
        signed: true,
        json: (body: Record<string, unknown>, status = 200) => {
          response = { body, status };
        },
      });

      return { handled, ...response };
    },
  };
}

describe("local demo state", () => {
  it("returns the Undo context, hides deleted posts and rejects deleting another author's post", async () => {
    const { call } = demo();
    expect((await call("DELETE", "/api/v1/posts/inference")).status).toBe(404);
    const deleted = await call("DELETE", "/api/v1/posts/post-1");
    expect(deleted).toMatchObject({
      status: 200,
      body: {
        id: "post-1",
        label: "Example",
        track: { handle: "ada", slug: "topology" },
        total: 1,
      },
    });
    expect((await call("GET", "/api/v1/posts/post-1")).status).toBe(404);
  });

  it("publishes the saved draft and serves the created post", async () => {
    const { drafts, call } = demo();
    const [id, draft] = [...drafts.entries()][0];
    const posted = await call("POST", `/api/v1/drafts/${id}/post`, {
      revision: draft.revision,
    });
    expect(posted.status).toBe(201);
    const page = await call("GET", `/api/v1/posts/${posted.body!.id}`);
    expect(page.body!.title).toBe(draft.content.title);
    expect(page.body!.share_url).toBe("/p/" + posted.body!.id);
    expect(page.body!.chunks).toHaveLength(1);
  });
  it.each([true, false])(
    "resolves a feed suggestion with add=%s",
    async (add) => {
      const { call } = demo();
      expect((await call("GET", "/api/v1/feed")).body!.prompts).toHaveLength(1);
      await call("POST", "/api/v1/follow-prompts/cuda", { add });
      const feed = (await call("GET", "/api/v1/feed")).body!;
      expect(feed.prompts).toEqual([]);
      expect(feed.following).toEqual(
        (await call("GET", "/api/v1/me/following")).body!.tracks,
      );
      expect(feed.following).toHaveLength(add ? 4 : 3);
    },
  );
  it("persists notification preferences across page loads", async () => {
    const { call } = demo();
    const settings = { reactions: false, follows: true, new_tracks: false };
    await call("PUT", "/api/v1/notifications/settings", settings);
    expect((await call("GET", "/api/v1/notifications")).body!.settings).toEqual(
      settings,
    );
  });
  it("keeps demo reactions local to each post", async () => {
    const { call } = demo();
    await call("PUT", "/api/v1/posts/measure/reaction", { kind: "insight" });
    expect(
      (await call("GET", "/api/v1/posts/measure")).body!.reactions,
    ).toMatchObject({ mine: "insight" });
    expect(
      (await call("GET", "/api/v1/posts/inference")).body!.reactions,
    ).toMatchObject({ mine: "sweet" });
  });
  it("persists a save toggle in the saved list", async () => {
    const { call } = demo();
    const initial = (await call("GET", "/api/v1/me/saved")).body!.items;
    expect(initial).toMatchObject([{ id: "measure" }]);
    await call("PUT", "/api/v1/posts/post-1/save");
    expect((await call("GET", "/api/v1/me/saved")).body!.items).toMatchObject([
      { id: "post-1", saved_at: expect.any(String) },
      { id: "measure" },
    ]);
    await call("DELETE", "/api/v1/posts/post-1/save");
    expect((await call("GET", "/api/v1/me/saved")).body!.items).toEqual(
      initial,
    );
  });
  it("updates only the author’s post and preserves its step", async () => {
    const { call } = demo();
    const content = {
      title: "Edited",
      v: 1,
      step_id: "step-1",
      chunks: [{ id: "original", blocks: [{ type: "text", md: "One < two" }] }],
    };
    expect(
      (await call("PUT", "/api/v1/posts/inference", { content })).status,
    ).toBe(403);
    expect(
      (await call("PUT", "/api/v1/posts/post-1", { content })).body,
    ).toEqual({ id: "post-1" });
    expect((await call("GET", "/api/v1/posts/post-1")).body).toMatchObject({
      title: "Edited",
      step_id: "step-1",
      chunks: [{ html: "<p>One &lt; two</p>", content: content.chunks[0] }],
    });
  });
  it("renders demo Markdown, inline formulas and quotes without executing pasted HTML", async () => {
    const { drafts, call } = demo();
    const [id, draft] = [...drafts.entries()][0];
    draft.content.chunks[0].blocks = [
      {
        type: "text",
        md: "**Bold** and *italic* with $x^2$ and `$code$`\n\n- [Read](https://example.com)\n- [Bad](javascript:alert(1))\n\n<img src=x onerror=alert(1)>",
      },
      { type: "quote", text: "Evidence", source: "A & B" },
    ];
    const posted = await call("POST", `/api/v1/drafts/${id}/post`, {
      revision: draft.revision,
    });
    const page = await call("GET", `/api/v1/posts/${posted.body!.id}`);
    const [chunk] = page.body!.chunks as { html: string }[];
    expect(chunk.html).toContain("<strong>Bold</strong> and <em>italic</em>");
    expect(chunk.html).toContain('<span class="math inline">x^2</span>');
    expect(chunk.html).toContain("<code>$code$</code>");
    expect(chunk.html).toContain('<li><a href="https://example.com">Read</a>');
    expect(chunk.html).toContain('<p class="source">— A &amp; B</p>');
    expect(chunk.html).not.toMatch(/<img|javascript:/);
  });

  it("retains a tombstone for discarded drafts", async () => {
    const { drafts, call } = demo();
    const id = [...drafts.keys()][0];
    await call("POST", `/api/v1/drafts/${id}/discard`);
    expect((await call("PUT", `/api/v1/drafts/${id}`)).status).toBe(410);
  });
});
