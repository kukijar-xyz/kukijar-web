import { redirect, type ActionFunctionArgs } from "react-router";
import { api, result, safeNext } from "../api/http.server";
import { mutation, value } from "../api/forms.server";
export const action = ({ request, params }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    const client = api(request),
      id = params.id || "",
      intent = value(f, "intent");
    if (params.kind === "follow") {
      if (intent === "unfollow")
        await result(
          client.DELETE("/api/v1/tracks/{id}/follow", {
            params: { path: { id } },
          }),
        );
      else
        await result(
          client.PUT("/api/v1/tracks/{id}/follow", {
            params: { path: { id } },
          }),
        );
    } else if (intent === "save")
      await result(
        client.PUT("/api/v1/posts/{id}/save", { params: { path: { id } } }),
      );
    else if (intent === "unsave")
      await result(
        client.DELETE("/api/v1/posts/{id}/save", { params: { path: { id } } }),
      );
    else if (intent === "react")
      await result(
        client.PUT("/api/v1/posts/{id}/reaction", {
          params: { path: { id } },
          body: {
            kind: value(f, "kind") as
              "sweet" | "insight" | "dope" | "curious" | "learned" | "slop",
            reason: value(f, "reason"),
          },
        }),
      );
    else if (intent === "unreact")
      await result(
        client.DELETE("/api/v1/posts/{id}/reaction", {
          params: { path: { id } },
        }),
      );
    else throw new Response("Unknown action", { status: 400 });
    return redirect(safeNext(f.get("next")), 303);
  });
