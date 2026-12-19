import { client } from "../../../api/client";

export function saveTrack(
    form: FormData,
    fields: { title: string; description: string },
    slug: string,
    track?: { id?: string } | null,
) {
    const topics = form.getAll("topics").map(String);

    if (track) {
        return client.PUT("/api/v1/tracks/{id}", {
            params: { path: { id: track.id! } },
            body: { ...fields, topics },
        });
    }

    return client.POST("/api/v1/tracks", { body: { ...fields, slug, topics } });
}
