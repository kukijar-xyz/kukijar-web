import { afterEach, expect, test, vi } from "vitest";
import { lookup, storeBookCover } from "../app/api/books.server";
import { save } from "../app/api/media.server";

vi.mock("../app/api/media.server", () => ({ save: vi.fn() }));

afterEach(() => {
    vi.unstubAllGlobals();
});

// Answers Open Library URLs from a map; anything else is a 404.
function library(answers: Record<string, unknown>) {
    const fetch = vi.fn(async (url: string) => {
        const path = url.replace(/^https:\/\/[^/]+/, "");

        if (!(path in answers)) {
            return new Response(null, { status: 404 });
        }

        return answers[path] instanceof Response
            ? (answers[path] as Response)
            : Response.json(answers[path]);
    });

    vi.stubGlobal("fetch", fetch);

    return fetch;
}

async function status(promise: Promise<unknown>) {
    const error = await promise.catch((error) => error);

    return error instanceof Response ? error.status : error;
}

test("a lookup fills the title, the work's authors, top chapters and the cover", async () => {
    library({
        "/isbn/9781603580557.json": {
            title: " Thinking in Systems ",
            works: [{ key: "/works/W1" }],
            table_of_contents: [
                { level: 0, title: "The Basics" },
                { level: 1, title: "A detail" },
                { title: "Leverage Points" },
            ],
        },
        "/works/W1.json": { authors: [{ author: { key: "/authors/A1" } }] },
        "/authors/A1.json": { name: "Donella Meadows" },
        "/b/isbn/9781603580557-M.jpg?default=false": new Response("jpg"),
    });

    expect(await lookup("978-1603 580557")).toEqual({
        isbn: "9781603580557",
        title: "Thinking in Systems",
        authors: "Donella Meadows",
        chapters: ["The Basics", "Leverage Points"],
        cover_url: "https://covers.openlibrary.org/b/isbn/9781603580557-M.jpg?default=false",
    });
});

test("a lookup refuses a bad ISBN and reports a missing book or Open Library outage", async () => {
    const fetch = library({});

    expect(await status(lookup("12345"))).toBe(422);
    expect(fetch).not.toHaveBeenCalled();
    expect(await status(lookup("9781603580557"))).toBe(404);
    library({ "/isbn/9781603580557.json": new Response(null, { status: 500 }) });
    expect(await status(lookup("9781603580557"))).toBe(502);
});

test("the cover copy stores only Open Library's large cover for the ISBN", async () => {
    const fetch = library({
        "/b/isbn/160358055X-L.jpg?default=false": new Response("jpg"),
    });

    vi.mocked(save).mockResolvedValue({
        path: "covers/u1/c.jpg",
        width: 1,
        height: 1,
    });

    expect(await storeBookCover("u1", "1-60358-055-x")).toMatchObject({
        path: "covers/u1/c.jpg",
    });

    expect(fetch.mock.calls[0][0]).toBe(
        "https://covers.openlibrary.org/b/isbn/160358055X-L.jpg?default=false",
    );

    expect(vi.mocked(save).mock.calls[0][2]).toBe("cover");
    expect(await status(storeBookCover("u1", "https://example.org"))).toBe(422);
});
