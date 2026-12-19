import type { ActionFunctionArgs } from "react-router";
import { checkOrigin, viewer } from "../api/http.server";
import { storeBookCover } from "../api/books.server";
import { store, uploadURL } from "../api/media.server";

// With a type and size it returns a presigned URL. With the uploaded key it stores the image.
// With an ISBN it stores Open Library's cover.
export async function action({ request }: ActionFunctionArgs) {
    checkOrigin(request);
    const me = await viewer(request);

    if (!me) {
        return Response.json(
            {
                error: { message: "Your session expired. Sign in again, then retry." },
            },
            { status: 401 },
        );
    }

    const body = await request.json().catch(() => ({}));

    if (body.isbn) {
        return Response.json(await storeBookCover(me.id, body.isbn));
    }

    if (body.key) {
        return Response.json(await store(me.id, body.key, body.kind));
    }

    return Response.json(await uploadURL(me.id, body.type, body.size));
}
