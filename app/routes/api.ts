import { recordMutation } from "../mutation-events.server";
import type { LoaderFunctionArgs } from "react-router";
import { apiOrigin, checkOrigin, cookie, timezone } from "../api/http.server";

// Callers choose the API URL and method. Analytics never changes the response.
export async function loader({ request }: Pick<LoaderFunctionArgs, "request">) {
  const url = new URL(request.url);
  const resource = url.pathname.split("/")[3];
  if (
    ![
      "me",
      "users",
      "tracks",
      "posts",
      "drafts",
      "images",
      "reads",
      "invites",
      "notifications",
      "follow-prompts",
      "colors",
      "topics",
      "handles",
      "slugs",
      "books",
    ].includes(resource)
  ) {
    return new Response(null, { status: 404 });
  }

  if (!["GET", "HEAD"].includes(request.method)) {
    checkOrigin(request);
  }

  const headers = new Headers();
  const token = cookie(request, "kk_at");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  headers.set("X-Timezone", timezone(request));
  headers.set("Accept", "application/json");
  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers.set("Content-Type", contentType);
  }

  try {
    const response = await fetch(apiOrigin() + url.pathname + url.search, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
      duplex: "half",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(30000)]),
    } as RequestInit);

    void recordMutation(request, response).catch(() => {
      console.warn("Could not record product event");
    });

    return new Response(response.body, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("content-type") || "application/json",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (request.signal.aborted) {
      throw error;
    }

    return Response.json(
      { error: { message: "We couldn’t reach kukijar. Please try again." } },
      { status: 502 },
    );
  }
}

export const action = loader;
