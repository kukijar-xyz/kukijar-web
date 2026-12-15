import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, ApiError, result } from "../api/http.server";
import { ApiButton } from "../components/api-form";
import { PostContent } from "../components/post-content";
import { PostCard } from "../components/posts";
import { Card, Heading, LinkButton, Stack, Tabs, Text } from "../components/ui";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    if (!params.handle?.startsWith("@")) {
      throw new Response("Not found", { status: 404 });
    }
    const path = { handle: params.handle.slice(1), slug: params.slug! };
    const detail = await result(
      api(request).GET("/api/v1/users/{handle}/tracks/{slug}", {
        params: { path },
      }),
    );
    let roadmap = null;
    try {
      roadmap = await result(
        api(request).GET("/api/v1/users/{handle}/tracks/{slug}/roadmap", {
          params: { path },
        }),
      );
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) {
        throw e;
      }
    }
    return { detail, roadmap };
  });
export default function Roadmap() {
  const { detail: d, roadmap: r } = useLoaderData<typeof loader>();
  const base = `/@${d.owner?.handle}/${d.track?.slug}`;
  return (
    <Stack>
      <Heading>{d.track?.title}</Heading>
      <Tabs
        value="roadmap"
        items={[
          { value: "kukis", label: "Kukis", to: base },
          { value: "roadmap", label: "Roadmap", to: base + "/roadmap" },
        ]}
      />
      {d.is_owner && !r?.club && (
        <LinkButton to={"/tracks/" + d.track?.id + "/roadmap/edit"}>
          {r ? "Edit roadmap" : "Create roadmap"}
        </LinkButton>
      )}
      {r?.steps?.map((s) => (
        <Card key={s.id}>
          <Stack>
            <Heading level={2}>
              {s.checked_at ? "✓ " : ""}
              {s.title}
            </Heading>
            <PostContent html={s.body_html} />
            {d.is_owner && !r.club && (
              <>
                {s.checked_at ? (
                  <ApiButton
                    action={() =>
                      client.DELETE(
                        "/api/v1/tracks/{id}/roadmap/steps/{step}/check",
                        { params: { path: { id: d.track!.id!, step: s.id! } } },
                      )
                    }
                    pending="Updating…"
                    success="Marked incomplete"
                  >
                    Mark incomplete
                  </ApiButton>
                ) : (
                  <ApiButton
                    action={() =>
                      client.PUT(
                        "/api/v1/tracks/{id}/roadmap/steps/{step}/check",
                        { params: { path: { id: d.track!.id!, step: s.id! } } },
                      )
                    }
                    pending="Checking…"
                    success="Step checked"
                  >
                    Check step
                  </ApiButton>
                )}
              </>
            )}
            {s.kukis?.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </Stack>
        </Card>
      ))}
      {!r && <Text>No roadmap yet.</Text>}
    </Stack>
  );
}
