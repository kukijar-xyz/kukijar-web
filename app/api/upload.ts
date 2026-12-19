import { fetchJSON, RequestError } from "./client";

const post = <T>(body: object) =>
    fetchJSON<T>("/uploads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });

type Stored = { path: string; width: number; height: number };

// The file goes straight to the bucket. Then this server cleans it and returns the path for the API.
export async function uploadImage(file: File, kind: "picture" | "avatar" | "cover") {
    const { key, url } = await post<{ key: string; url: string }>({
        type: file.type,
        size: file.size,
    });

    const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
    });

    if (!response.ok) {
        throw new RequestError(response.status, "The upload failed. Please try again.");
    }

    return post<Stored>({ key, kind });
}

// The server copies Open Library's cover for the ISBN into the bucket.
export const storeBookCover = (isbn: string) => post<Stored>({ isbn });
