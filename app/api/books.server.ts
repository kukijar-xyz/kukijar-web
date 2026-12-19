import { save } from "./media.server";

// Open Library is free and needs no key.
const library = "https://openlibrary.org";

const coverURL = (isbn: string, size: "M" | "L") =>
    `https://covers.openlibrary.org/b/isbn/${isbn}-${size}.jpg?default=false`;

type Key = { key?: string };
type Edition = {
    title?: string;
    authors?: Key[];
    works?: Key[];
    table_of_contents?: { level?: number; title?: string }[];
};

export type Book = {
    isbn: string;
    title: string;
    authors: string;
    chapters: string[];
    cover_url: string;
};

function fail(status: number, message: string, field?: string) {
    return Response.json({ error: { message, field } }, { status });
}

// It removes spaces and dashes and accepts 10 or 13 digits. An ISBN-10 can end in X.
export function normISBN(value: unknown) {
    const isbn = String(value).replace(/[ -]/g, "").toUpperCase();

    if (!/^(\d{9}[\dX]|\d{13})$/.test(isbn)) {
        throw fail(422, "An ISBN has 10 or 13 digits.", "isbn");
    }

    return isbn;
}

async function get(url: string, signal: AbortSignal) {
    const response = await fetch(url, { signal });

    if (response.status === 404) {
        throw fail(404, "Open Library doesn't know this ISBN. Fill in the book.");
    }

    if (!response.ok) {
        throw new Error("Open Library answered " + response.status);
    }

    return response;
}

const getJSON = async <T>(path: string, signal: AbortSignal): Promise<T> =>
    (await get(library + path, signal)).json();

// What Open Library knows about the edition, to fill the Start a read form. Any field can be empty.
export async function lookup(value: unknown): Promise<Book> {
    const isbn = normISBN(value);
    const signal = AbortSignal.timeout(5000);

    try {
        const edition = await getJSON<Edition>(`/isbn/${isbn}.json`, signal);
        let authors = edition.authors ?? [];
        const work = edition.works?.[0]?.key;

        // Many editions name their authors only on the work.
        if (!authors.length && work?.startsWith("/works/")) {
            const found = await getJSON<{ authors?: { author: Key }[] }>(
                work + ".json",
                signal,
            ).catch(() => null);

            authors = found?.authors?.map((entry) => entry.author) ?? [];
        }

        const names = await Promise.all(
            authors
                .slice(0, 5)
                .filter((author) => author.key?.startsWith("/authors/"))
                .map((author) =>
                    getJSON<{ name?: string }>(author.key + ".json", signal).then(
                        (author) => author.name || "",
                        () => "",
                    ),
                ),
        );

        // A cover redirects to slow archive.org, so the redirect alone says that it exists.
        const cover = await fetch(coverURL(isbn, "M"), {
            signal,
            redirect: "manual",
        }).then(
            (response) => (response.status === 302 || response.ok ? coverURL(isbn, "M") : ""),
            () => "",
        );

        return {
            isbn,
            title: edition.title?.trim() || "",
            authors: names.filter(Boolean).join(", "),
            chapters: (edition.table_of_contents ?? [])
                .filter((chapter) => !chapter.level && chapter.title?.trim())
                .map((chapter) => chapter.title!.trim()),
            cover_url: cover,
        };
    } catch (error) {
        if (error instanceof Response) {
            throw error;
        }

        throw fail(502, "Open Library didn't answer. Fill in the book, or try again later.");
    }
}

// It copies Open Library's large cover into the bucket, processed like an uploaded cover.
export async function storeBookCover(userId: string, value: unknown) {
    const isbn = normISBN(value);
    const response = await get(coverURL(isbn, "L"), AbortSignal.timeout(10000));

    return save(userId, new Uint8Array(await response.arrayBuffer()), "cover");
}
