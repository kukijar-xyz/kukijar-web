import type { LoaderFunctionArgs } from "react-router";
import { lookup } from "../api/books.server";
import { viewer } from "../api/http.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
    if (!(await viewer(request))) {
        return Response.json(
            {
                error: { message: "Your session expired. Sign in again, then retry." },
            },
            { status: 401 },
        );
    }

    return Response.json(await lookup(params.isbn));
}
