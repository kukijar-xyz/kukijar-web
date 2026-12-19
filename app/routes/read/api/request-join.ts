import { client } from "../../../api/client";

export function requestJoin(slug: string, form: FormData) {
    return client.POST("/api/v1/reads/{slug}/requests", {
        params: { path: { slug } },
        body: {
            answer: String(form.get("answer")),
            track_name: String(form.get("track_name")),
        },
    });
}
