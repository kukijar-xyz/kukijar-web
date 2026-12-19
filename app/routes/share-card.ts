import type { LoaderFunctionArgs } from "react-router";
import { page } from "@api/forms.server";
import { api, result } from "@api/http.server";
import { cardResponse } from "@share-card/response.server";
import { postCardVersion } from "@share-card/version.server";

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

        const { renderShareCard } = await import("@share-card/render.server");

        return cardResponse(request, id, postCardVersion(post), () => renderShareCard(post));
    });
