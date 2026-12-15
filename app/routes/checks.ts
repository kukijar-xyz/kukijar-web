import type { LoaderFunctionArgs } from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { page } from "../api/forms.server";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    const value = new URL(request.url).searchParams.get("value") || "";
    const client = api(request);
    switch (params.kind) {
      case "handle":
        return result(
          client.GET("/api/v1/handles/{handle}", {
            params: { path: { handle: value } },
          }),
        );
      case "slug":
        await requireViewer(request);
        return result(
          client.GET("/api/v1/slugs/{slug}", {
            params: { path: { slug: value } },
          }),
        );
      case "steps":
        await requireViewer(request);
        return result(
          client.GET("/api/v1/tracks/{id}/steps", {
            params: { path: { id: value } },
          }),
        );
      case "isbn":
        await requireViewer(request);
        return result(
          client.GET("/api/v1/books/{isbn}", {
            params: { path: { isbn: value } },
          }),
        );
      default:
        throw new Response("Not found", { status: 404 });
    }
  });
