import { afterEach, expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";
import { mediaFile } from "../app/api/media.server";
import { chapterLabel, renderBookCard } from "../app/share-card/book.server";

vi.mock("../app/api/media.server", () => ({ mediaFile: vi.fn() }));

const book = {
    id: "book",
    title: "Designing Data-Intensive Applications, 2nd edition",
    authors: "Martin Kleppmann and Chris Riccomini",
    host: { id: "host", name: "Orkhan Huseynli", color: "blue" },
    chapters: 14,
    current: 6,
    chapter_list: [{ n: 6, title: "Replication" }],
};

test("book cards show the current chapter, upcoming pace or finished state", () => {
    const soon = {
        ...book,
        title: "Crafting Interpreters",
        authors: "Robert Nystrom",
        host: { id: "host", name: "Tomás Ruiz", color: "orange" },
        starts_on: "2026-04-12",
        current: 0,
        chapters: 30,
    };

    expect(chapterLabel(book)).toBe("Now on chapter 6: Replication");
    expect(chapterLabel(soon)).toBe("Starts Apr 12, a chapter every week");
    expect(chapterLabel({ ...soon, pace_days: 14 })).toBe("Starts Apr 12, a chapter every 2 weeks");
    expect(chapterLabel({ ...book, ended: true })).toBe("Finished. Read every chapter’s kukis");
});

afterEach(() => {
    vi.unstubAllEnvs();
});

test("only this app's media can replace the illustrated cover", async () => {
    const readCover = vi.mocked(mediaFile);

    vi.stubEnv("APP_URL", "https://kukijar.xyz");
    const illustrated = await renderBookCard(book);

    const foreign = await renderBookCard({
        ...book,
        cover_url: "https://example.org/media/book.jpg",
    });

    expect(readCover).not.toHaveBeenCalled();
    expect(foreign.equals(illustrated)).toBe(true);

    const cover_url = "https://kukijar.xyz/media/covers/u1/book.png";

    readCover.mockResolvedValueOnce(new Response(null, { status: 404 }));
    expect((await renderBookCard({ ...book, cover_url })).equals(illustrated)).toBe(true);
    expect(readCover).toHaveBeenCalledWith("covers/u1/book.png");

    readCover.mockResolvedValueOnce(
        new Response(readFileSync("public/static/img/og-home.png"), {
            headers: { "content-type": "image/png" },
        }),
    );

    const uploaded = await renderBookCard({ ...book, cover_url });

    expect(uploaded.equals(illustrated)).toBe(false);
});
