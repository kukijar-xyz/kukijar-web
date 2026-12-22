import { describe, expect, it } from "vitest";
import { hasWords } from "@components/comments/comment-box";
import { linkMentions } from "@components/comments/mentions";
import { withExcerpts } from "@routes/notifications/utils/excerpts";
import { noticePath } from "@routes/notifications/utils/notice-path";
import {
    addReply,
    appendPage,
    eraseComment,
    replaceComment,
    type Comment,
} from "@components/comments/threads";

const reply = (id: string, parent: string): Comment => ({ id, parent_id: parent, state: "live" });

describe("linkMentions", () => {
    it("links known members only, outside code, formulas and links", () => {
        const html =
            '<p>@Orkan and @nobody, see <code>@orkan</code>, <span class="math inline">@orkan</span> and <a href="/x">@orkan</a>. Mail a@orkan.</p>';

        expect(linkMentions(html, ["orkan"])).toBe(
            '<p><a class="mention" href="/@orkan">@Orkan</a> and @nobody, see <code>@orkan</code>, <span class="math inline">@orkan</span> and <a href="/x">@orkan</a>. Mail a@orkan.</p>',
        );
    });

    it("keeps text after a formula linkable", () => {
        expect(linkMentions('<p><span class="math inline">x</span> @ada.</p>', ["ada"])).toBe(
            '<p><span class="math inline">x</span> <a class="mention" href="/@ada">@ada</a>.</p>',
        );
    });
});

describe("comment threads", () => {
    const threads: Comment[] = [
        { id: "a", parent_id: null, state: "live", replies: [reply("a1", "a")] },
        { id: "b", parent_id: null, state: "live", replies: [] },
    ];

    it("keeps a deleted comment with replies as a placeholder", () => {
        const [first] = eraseComment(threads, threads[0], "remove");

        expect(first).toMatchObject({
            id: "a",
            state: "removed",
            author: null,
            replies: [{ id: "a1" }],
        });
    });

    it("erases a comment without replies", () => {
        expect(eraseComment(threads, threads[1], "delete").map((t) => t.id)).toEqual(["a"]);
    });

    it("takes an empty placeholder with its last reply, unless earlier replies remain", () => {
        const placeholder = eraseComment(threads, threads[0], "delete");

        expect(eraseComment(placeholder, reply("a1", "a"), "delete").map((t) => t.id)).toEqual([
            "b",
        ]);

        const older = [{ ...placeholder[0], earlier: true }, placeholder[1]];

        expect(eraseComment(older, reply("a1", "a"), "delete")[0]).toMatchObject({
            id: "a",
            replies: [],
        });
    });

    it("adds and edits replies in place and skips repeated comments on later pages", () => {
        const added = addReply(threads, reply("b1", "b"));

        expect(added[1].replies?.map((r) => r.id)).toEqual(["b1"]);

        expect(replaceComment(added, { id: "b", state: "live", edited: true })[1]).toMatchObject({
            edited: true,
            replies: [{ id: "b1" }],
        });

        expect(appendPage(threads, [{ id: "b" }, { id: "c" }]).map((t) => t.id)).toEqual([
            "a",
            "b",
            "c",
        ]);
    });
});

describe("comment notices", () => {
    it("link to the comment and keep the comment as the excerpt", () => {
        const [notice] = withExcerpts([
            {
                kind: "reply",
                post_id: "inference",
                comment_id: "c1",
                excerpt: "Yes, same idea.",
                post_html: "<p>The kuki</p>",
            },
        ]);

        expect(notice.excerpt).toBe("Yes, same idea.");
        expect(noticePath(notice)).toBe("/p/inference?comment=c1");

        expect(withExcerpts([{ kind: "reaction", post_html: "<p>The kuki</p>" }])[0].excerpt).toBe(
            "The kuki",
        );
    });
});

describe("hasWords", () => {
    it("needs more than the @name a reply starts with", () => {
        expect(hasWords([])).toBe(false);
        expect(hasWords([{ type: "text", md: "@orkan " }])).toBe(false);
        expect(hasWords([{ type: "text", md: "@orkan thanks" }])).toBe(true);
        expect(hasWords([{ type: "code", text: "x" }])).toBe(true);
    });
});
