import { createElement, Fragment } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { ClubDetails } from "@routes/notifications/components/club-details";
import { NoticeSentence } from "@routes/notifications/components/notice-sentence";
import type { Notice } from "@routes/notifications/utils/excerpts";

const read = { slug: "systems", title: "Thinking in Systems", cover_url: null };
const host = { id: "host", name: "Tomás Ruiz", handle: "tomas", color: "blue" };

function render(notice: Partial<Notice>) {
    const props = { notice: { id: "n", at: "2026-12-20T12:00:00Z", ...notice } as Notice };

    return renderToStaticMarkup(
        createElement(
            MemoryRouter,
            null,
            createElement(Fragment, null, [
                createElement("p", { key: "s" }, createElement(NoticeSentence, props)),
                createElement(ClubDetails, { key: "d", ...props }),
            ]),
        ),
    );
}

const text = (html: string) => html.replace(/<[^>]+>/g, "");

describe("book club notices", () => {
    it("counts the other people who asked to join and links to the requests", () => {
        const html = render({ kind: "club_request", actors: [host], count: 2, read });

        expect(text(html)).toContain("Tomás Ruiz and 2 others asked to join your read of");
        expect(text(html)).toContain("Review requests");
        expect(text(html)).not.toContain("The read is full");
    });

    it("says when a read is full", () => {
        const html = render({
            kind: "club_request",
            actors: [host],
            read: { ...read, full: true },
        });

        expect(text(html)).toContain("The read is full. New people can join when a place opens.");
        expect(text(html)).toContain("See requests");
    });

    it("posts to the member's track from an open chapter", () => {
        const html = render({
            kind: "chapter_open",
            read,
            chapter: 2,
            chapter_title: "Stocks",
            track: { id: "track-1", slug: "systems", title: "Systems" },
        });

        expect(text(html)).toContain("Chapter 2 · Stocks is open in Thinking in Systems");
        expect(html).toContain('href="/write?track=track-1"');
    });

    it.each([
        ["2099-01-05", "Chapter 1 opens Mon 5 Jan."],
        ["2020-01-06", "Until the read ends"],
    ])("mentions the start of an approved read only before it starts (%s)", (day, first) => {
        const html = render({
            kind: "club_approved",
            actors: [host],
            read: { ...read, starts_on: day },
        });

        expect(text(html)).toContain("You’re in. Tomás Ruiz approved you for");
        expect(text(html).split("Thinking in Systems")[1]).toMatch(new RegExp("^" + first));
    });

    it("sends a removed member to their own track", () => {
        const html = render({
            kind: "club_removed",
            read,
            track: { id: "track-1", slug: "systems", title: "Systems", handle: "ada" },
        });

        expect(text(html)).toContain("You’re no longer in the read of Thinking in Systems");
        expect(html).toContain('href="/@ada/systems"');
    });
});
