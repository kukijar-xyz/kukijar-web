import { client } from "../../../api/client";

export function saveChapters(slug: string, chapters: { id: string; title: string }[]) {
    return client.PUT("/api/v1/reads/{slug}/chapters", {
        params: { path: { slug } },
        body: {
            chapters: chapters.map((chapter) => ({
                id: chapter.id.startsWith("new-") ? undefined : chapter.id,
                title: chapter.title,
            })),
        },
    });
}
