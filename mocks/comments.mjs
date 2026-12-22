import { randomUUID } from "node:crypto";
import { ulid } from "ulid";

// Demo comments: the contract of /api/v1/posts/{id}/comments and /api/v1/comments/*, in memory.
const kinds = [
    { id: "sweet", emoji: "🍪", label: "Sweet" },
    { id: "insight", emoji: "💡", label: "Insightful" },
    { id: "dope", emoji: "🔥", label: "Dope" },
    { id: "curious", emoji: "👀", label: "Interesting" },
    { id: "learned", emoji: "🧠", label: "Learned this" },
];

const PAGE = 20;

export function createComments({ viewer, people, posts, renderChunk }) {
    const comments = new Map();
    const handles = () => new Set([viewer, ...people].map((p) => p.handle.toLowerCase()));

    const text = (content) =>
        content.blocks
            .filter((block) => block.type === "text")
            .map((block) => block.md || "")
            .join("\n");

    const mentions = (content) => {
        const known = handles();
        const plain = text(content).replace(/`[^`]*`|\$[^$\n]+\$/g, "");
        const found = [...plain.matchAll(/@([\w.]+)/g)].map((m) => m[1].toLowerCase());

        return [...new Set(found.filter((handle) => known.has(handle)))];
    };

    function add(postId, author, md, { parent = null, minutes = 0, reacted = {} } = {}) {
        const content = { id: randomUUID(), blocks: [{ type: "text", md }] };

        const comment = {
            id: ulid(Date.now() - minutes * 60000),
            post_id: postId,
            parent_id: parent,
            author,
            content,
            html: renderChunk(content),
            state: "live",
            edited: false,
            created_at: new Date(Date.now() - minutes * 60000).toISOString(),
            reactions: new Map(Object.entries(reacted)),
        };

        comments.set(comment.id, comment);

        return comment.id;
    }

    const replies = (id) =>
        [...comments.values()]
            .filter((c) => c.parent_id === id)
            .sort((a, b) => a.id.localeCompare(b.id));

    function summarize(comment) {
        const counts = new Map();

        for (const kind of comment.reactions.values()) {
            counts.set(kind, (counts.get(kind) || 0) + 1);
        }

        const top = [...counts]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([id]) => kinds.find((kind) => kind.id === id));

        return {
            top,
            summary: top[0] ? "Mostly " + top[0].label.toLowerCase() : "",
            mine: comment.reactions.get(viewer.id) ?? null,
        };
    }

    function view(comment, signed, from) {
        const post = posts.get(comment.post_id);
        const thread = comment.parent_id ? [] : replies(comment.id);
        const start = from ? thread.findIndex((r) => r.id === from) : thread.length - 2;
        const shown = thread.slice(Math.max(0, start));

        const shared = {
            id: comment.id,
            parent_id: comment.parent_id,
            state: comment.state,
            created_at: comment.created_at,
            replies: shown.map((r) => view(r, signed)),
            earlier: shown.length < thread.length,
        };

        if (comment.state !== "live") {
            return { ...shared, author: null, html: "", reactions: {}, actions: [] };
        }

        const mine = signed && comment.author.id === viewer.id;
        let actions = [];

        if (mine) {
            actions = ["edit", "delete"];
        } else if (signed && post.author.id === viewer.id) {
            actions = ["remove"];
        }

        return {
            ...shared,
            author: comment.author,
            kuki_author: comment.author.id === post.author.id,
            html: comment.html,
            content: mine ? comment.content : undefined,
            image_urls: mine ? {} : undefined,
            mentions: mentions(comment.content),
            edited: comment.edited,
            reactions: signed ? summarize(comment) : { ...summarize(comment), mine: null },
            actions,
        };
    }

    function check(content) {
        const blocks = content?.blocks || [];

        const words = text(content || { blocks })
            .replace(/^\s*@[\w.]+/, "")
            .trim();

        if (!words && !blocks.some((block) => block.type !== "text")) {
            return "Write something first.";
        }

        if (blocks.some((block) => !["text", "code", "picture", "formula"].includes(block.type))) {
            return "Comments take text, code, a picture and formulas.";
        }

        if (blocks.filter((block) => block.type === "picture").length > 1) {
            return "A comment can have 1 picture.";
        }

        return "";
    }

    function remove(comment) {
        const kids = comment.parent_id ? [] : replies(comment.id);

        if (kids.length) {
            Object.assign(comment, {
                state: comment.author.id === viewer.id ? "deleted" : "removed",
                author: null,
                content: null,
                html: "",
                reactions: new Map(),
            });

            return;
        }

        comments.delete(comment.id);

        const parent = comments.get(comment.parent_id);

        if (parent && parent.state !== "live" && !replies(parent.id).length) {
            comments.delete(parent.id);
        }
    }

    return {
        add,
        async handle({ method, path, url, body, json, res, signed }) {
            const missing = () => {
                json({ error: { code: "not_found", message: "Comment not found." } }, 404);

                return true;
            };

            const refuse = (message, status = 422) => {
                json({ error: { code: "invalid", message } }, status);

                return true;
            };

            const list = path.match(/^\/api\/v1\/posts\/([^/]+)\/comments$/);

            if (list) {
                const post = posts.get(list[1]);

                if (!post || post.deleted) {
                    json({ error: { code: "not_found", message: "Kuki not found." } }, 404);

                    return true;
                }

                if (method === "POST") {
                    const problem = check(body.content);
                    const parent = comments.get(body.parent_id);

                    if (
                        body.parent_id &&
                        (!parent || parent.parent_id || parent.post_id !== post.id)
                    ) {
                        return refuse("You can reply to a comment on this kuki only.");
                    }

                    if (problem) {
                        return refuse(problem);
                    }

                    const id = add(post.id, viewer, "", { parent: body.parent_id || null });
                    const comment = comments.get(id);

                    comment.content = body.content;
                    comment.html = renderChunk(body.content);
                    json(view(comment, signed), 201);

                    return true;
                }

                const top = [...comments.values()]
                    .filter((c) => c.post_id === post.id && !c.parent_id)
                    .sort((a, b) => a.id.localeCompare(b.id));

                const cursor = url.searchParams.get("cursor");
                const after = cursor ? top.filter((c) => c.id > cursor) : top;
                const page = after.slice(0, PAGE);

                const answer = {
                    items: page.map((c) => view(c, signed)),
                    next: after.length > PAGE ? page.at(-1).id : undefined,
                };

                const linkedId = url.searchParams.get("comment");

                if (linkedId) {
                    const linked = comments.get(linkedId);

                    if (linked?.post_id === post.id) {
                        const root = linked.parent_id ? comments.get(linked.parent_id) : linked;

                        answer.linked = view(
                            root,
                            signed,
                            linked.parent_id ? linked.id : undefined,
                        );
                    } else {
                        answer.linked_gone = true;
                    }
                }

                json(answer);

                return true;
            }

            const one = path.match(/^\/api\/v1\/comments\/([^/]+)(?:\/(replies|reaction))?$/);

            if (!one) {
                return false;
            }

            const comment = comments.get(one[1]);

            if (!comment || posts.get(comment.post_id)?.deleted) {
                return missing();
            }

            if (one[2] === "replies") {
                if (comment.parent_id) {
                    return missing();
                }

                const cursor = url.searchParams.get("cursor");
                const older = replies(comment.id).filter((r) => !cursor || r.id < cursor);
                const page = older.slice(-PAGE);

                json({
                    items: page.map((r) => view(r, signed)),
                    next: older.length > PAGE ? page[0].id : undefined,
                });

                return true;
            }

            if (one[2] === "reaction") {
                if (comment.state !== "live") {
                    return missing();
                }

                if (method === "PUT") {
                    if (!kinds.some((kind) => kind.id === body.kind)) {
                        return refuse("Pick one of the 5 reactions.");
                    }

                    comment.reactions.set(viewer.id, body.kind);
                } else {
                    comment.reactions.delete(viewer.id);
                }

                json(summarize(comment));

                return true;
            }

            if (method === "PUT") {
                if (comment.state !== "live") {
                    return refuse("This comment was deleted.");
                }

                if (comment.author.id !== viewer.id) {
                    return refuse("You can edit only your own comments.", 403);
                }

                const problem = check(body.content);

                if (problem) {
                    return refuse(problem);
                }

                Object.assign(comment, {
                    content: body.content,
                    html: renderChunk(body.content),
                    edited: true,
                });

                json(view(comment, signed));

                return true;
            }

            if (method === "DELETE") {
                const own = comment.author?.id === viewer.id;

                if (!own && posts.get(comment.post_id).author.id !== viewer.id) {
                    return refuse("You can delete only your own comments.", 403);
                }

                remove(comment);
                res.writeHead(204);
                res.end();

                return true;
            }

            return false;
        },
    };
}
