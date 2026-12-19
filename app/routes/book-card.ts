import type { LoaderFunctionArgs } from "react-router";
import { page } from "@api/forms.server";
import { api, result } from "@api/http.server";
import { cardResponse } from "@share-card/response.server";
import { bookCardVersion } from "@share-card/version.server";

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

        const { renderBookCard } = await import("@share-card/book.server");

        return cardResponse(request, "reads/" + slug, bookCardVersion(read), () =>
            renderBookCard(read),
        );
    });
