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
        handler,
        call: async (method: string, path: string, body = {}, signed = true) => {
            let response: { body: Record<string, unknown>; status: number } | undefined;

            const handled = await handler({
                req: { method, headers: { "content-type": "application/json" } },
                res: {
                    writeHead: (status: number) => {
                        response = { body: {}, status };
                    },
                    end: () => {},
                },
                path: path.split("?")[0],
                url: new URL(path, "http://localhost"),
                raw: JSON.stringify(body),
                signed,
                json: (body: Record<string, unknown>, status = 200) => {
                    response = { body, status };
                },
            });

            return { handled, ...response };
        },
    };
}

describe("local demo state", () => {
    it("keeps the same club ID across list and detail and includes person IDs", async () => {
        const { call } = demo();
        const list = await call("GET", "/api/v1/reads");
        const detail = await call("GET", "/api/v1/reads/thinking-in-systems");

        expect(detail.body?.id).toEqual(expect.any(String));

        expect(list.body?.underway).toContainEqual(
            expect.objectContaining({
                id: detail.body?.id,
                slug: "thinking-in-systems",
            }),
        );

        const post = await call("GET", "/api/v1/posts/inference");

        expect(post.body?.author).toMatchObject({
            id: "user-orkan",
            handle: "orkan",
        });

        const invite = await call("GET", "/api/v1/invites/sample");

        expect(invite.body?.inviter).toMatchObject({ id: "ada" });
    });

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

    it.each([true, false])("resolves a feed suggestion with add=%s", async (add) => {
        const { call } = demo();

        expect((await call("GET", "/api/v1/feed")).body!.prompts).toHaveLength(1);
        await call("POST", "/api/v1/follow-prompts/cuda", { add });
        const feed = (await call("GET", "/api/v1/feed")).body!;

        expect(feed.prompts).toEqual([]);
        expect(feed.following).toEqual((await call("GET", "/api/v1/me/following")).body!.tracks);
        expect(feed.following).toHaveLength(add ? 4 : 3);
    });

    it("persists notification preferences across page loads", async () => {
        const { call } = demo();

        const settings = {
            reactions: false,
            follows: true,
            new_tracks: false,
            book_clubs: true,
            comments: true,
        };

        await call("PATCH", "/api/v1/notifications/settings", { reactions: false });
        await call("PATCH", "/api/v1/notifications/settings", { new_tracks: false });
        expect((await call("GET", "/api/v1/notifications")).body!.settings).toEqual(settings);
    });

    it("keeps demo reactions local to each post", async () => {
        const { call } = demo();

        await call("PUT", "/api/v1/posts/measure/reaction", { kind: "insight" });

        expect((await call("GET", "/api/v1/posts/measure")).body!.reactions).toMatchObject({
            mine: "insight",
        });

        expect((await call("GET", "/api/v1/posts/inference")).body!.reactions).toMatchObject({
            mine: "sweet",
        });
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
        expect((await call("GET", "/api/v1/me/saved")).body!.items).toEqual(initial);
    });

    it("updates only the author’s post and preserves its step", async () => {
        const { call } = demo();

        const content = {
            title: "Edited",
            v: 1,
            step_id: "step-1",
            chunks: [{ id: "original", blocks: [{ type: "text", md: "One < two" }] }],
        };

        expect((await call("PUT", "/api/v1/posts/inference", { content })).status).toBe(403);

        expect((await call("PUT", "/api/v1/posts/post-1", { content })).body).toEqual({
            id: "post-1",
        });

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

    it("keeps profile changes and an intentionally empty bio", async () => {
        const { call } = demo();

        await call("PATCH", "/api/v1/me", {
            display_name: "Ada Byron",
            bio: "",
            color: "teal",
        });

        expect((await call("GET", "/api/v1/users/ada")).body).toMatchObject({
            name: "Ada Byron",
            bio: "",
            color: "teal",
        });

        expect((await call("GET", "/api/v1/handles/orkan")).body).toMatchObject({
            available: false,
        });
    });

    it("does not expose saved posts, author tools or drafts to guests", async () => {
        const { call } = demo();

        await call("PUT", "/api/v1/posts/post-1/save");

        for (const path of ["/api/v1/me/saved", "/api/v1/drafts", "/api/v1/notifications"]) {
            expect((await call("GET", path, {}, false)).status).toBe(401);
        }

        const post = await call("GET", "/api/v1/posts/post-1", {}, false);

        expect(post.body).toMatchObject({
            saved: false,
            own: false,
            following: false,
        });

        expect(post.body!.chunks).toEqual([{ position: 1, html: "<p>Example</p>" }]);
    });

    it("keeps the member track and protects host membership when leaving", async () => {
        const { call } = demo();
        const club = "/api/v1/reads/the-art-of-doing-science";

        expect((await call("GET", club)).body!.state).toBe("member");
        expect((await call("POST", club + "/leave")).body!.state).toBe("none");

        expect(
            (await call("GET", "/api/v1/users/ada/tracks/science-notes")).body!.club,
        ).toBeFalsy();

        expect((await call("POST", "/api/v1/reads/thinking-in-systems/leave")).status).toBe(403);
    });

    it("returns the existing kuki on a repeated publish and prevents stale saves", async () => {
        const { call, drafts } = demo();
        const [id, draft] = [...drafts.entries()][0];
        const path = "/api/v1/drafts/" + id;

        const first = await call("POST", path + "/post", {
            revision: draft.revision,
        });

        const second = await call("POST", path + "/post", {
            revision: draft.revision,
        });

        expect(second.body!.id).toBe(first.body!.id);
        expect((await call("PUT", path, { base_revision: draft.revision })).status).toBe(409);
    });

    it("keeps rendered roadmap notes and rejects an outdated edit", async () => {
        const { call } = demo();
        const path = "/api/v1/tracks/track-1/roadmap";

        const edit = {
            version: 1,
            steps: [{ title: "First", body_md: "**Check**" }],
        };

        expect((await call("PUT", path, edit)).body!.steps).toMatchObject([
            { body_html: "<p><strong>Check</strong></p>" },
        ]);

        expect((await call("PUT", path, edit)).status).toBe(409);
    });

    it("shows uploaded photos on the profile and clears them when removed", async () => {
        const { handler, call } = demo();

        await call("PUT", "/api/v1/me/avatar", { path: "avatars/ada/photo.jpg" });

        expect((await call("GET", "/api/v1/users/ada")).body!.photo_url).toBe(
            "/media/avatars/ada/photo.jpg",
        );

        await handler({
            path: "/api/v1/me/avatar",
            signed: true,
            req: { method: "DELETE" },
            res: {
                writeHead: (status: number) => expect(status).toBe(204),
                end: () => {},
            },
        });

        expect((await call("GET", "/api/v1/users/ada")).body!.photo_url).toBeNull();
    });

    it("retains a tombstone for discarded drafts", async () => {
        const { drafts, call } = demo();
        const id = [...drafts.keys()][0];

        await call("POST", `/api/v1/drafts/${id}/discard`);
        expect((await call("PUT", `/api/v1/drafts/${id}`)).status).toBe(410);
    });

    it("lists, writes, edits and deletes comments like the API", async () => {
        const { call } = demo();
        const content = (md: string) => ({ id: "c", blocks: [{ type: "text", md }] });
        const list = await call("GET", "/api/v1/posts/inference/comments");
        const items = list.body?.items as { id: string; replies: unknown[]; earlier: boolean }[];

        expect(items[0]).toMatchObject({ earlier: true });
        expect(items[0].replies).toHaveLength(2);

        expect(
            (
                await call(
                    "POST",
                    "/api/v1/posts/inference/comments",
                    { content: content("Hi") },
                    false,
                )
            ).status,
        ).toBe(401);

        expect(
            (
                await call("POST", "/api/v1/posts/inference/comments", {
                    content: content("@orkan "),
                })
            ).status,
        ).toBe(422);

        const comment = await call("POST", "/api/v1/posts/inference/comments", {
            content: content("Is it on by default?"),
        });

        expect(comment.status).toBe(201);
        expect(comment.body).toMatchObject({ actions: ["edit", "delete"], state: "live" });

        const id = comment.body?.id as string;

        const reply = await call("POST", "/api/v1/posts/inference/comments", {
            content: content("Yes"),
            parent_id: id,
        });

        expect(reply.body).toMatchObject({ parent_id: id });

        const edited = await call("PUT", "/api/v1/comments/" + id, {
            content: content("Is it on by default in vLLM?"),
        });

        expect(edited.body).toMatchObject({ edited: true });

        await call("DELETE", "/api/v1/comments/" + id);

        const linked = await call("GET", "/api/v1/posts/inference/comments?comment=" + id);

        expect(linked.body?.linked).toMatchObject({ id, state: "deleted", author: null });
    });
});
