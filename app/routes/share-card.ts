import type { LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, result } from "../api/http.server";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
    page(async () => {
        const id = params.file?.match(/^([a-zA-Z0-9_-]+)\.png$/)?.[1];

        if (!id) {
            throw new Response("Not found", { status: 404 });
        }

        // A publicly cached card must never use the viewer's session.
        const guest = api(new Request(request.url, { signal: request.signal }));

        const post = await result(
            guest.GET("/api/v1/posts/{id}", {
                params: { path: { id } },
            }),
        );

        if (!post.author?.handle) {
            throw new Response("Not found", { status: 404 });
        }

        let cache = "public, max-age=3600";

        if (new URL(request.url).searchParams.get("v")) {
            cache = "public, max-age=31536000, immutable";
        }

        const { renderShareCard } = await import("../share-card/render.server");
        const png = await renderShareCard(post);

        return new Response(new Uint8Array(png), {
            headers: { "Content-Type": "image/png", "Cache-Control": cache },
        });
    });
