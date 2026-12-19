import type { LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, result } from "../api/http.server";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
    page(async () => {
        const slug = params.file?.match(/^([a-zA-Z0-9_-]+)\.png$/)?.[1];

        if (!slug) {
            throw new Response("Not found", { status: 404 });
        }

        const guest = api(new Request(request.url, { signal: request.signal }));

        const read = await result(
            guest.GET("/api/v1/reads/{slug}", {
                params: { path: { slug } },
            }),
        );

        const { renderBookCard } = await import("../share-card/book.server");
        const png = await renderBookCard(read);

        return new Response(new Uint8Array(png), {
            headers: {
                "Content-Type": "image/png",
                "Cache-Control": "public, max-age=3600",
            },
        });
    });
