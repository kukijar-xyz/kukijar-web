import { Form } from "../components/form";
import {
  useLoaderData,
  useActionData,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result, ApiError } from "../api/http.server";
import { page, mutation, value } from "../api/forms.server";
import {
  Button,
  Card,
  Heading,
  LinkButton,
  Stack,
  Status,
  Tabs,
  Text,
} from "../components/ui";
import { PostContent } from "../components/post-content";
import { PostCard } from "../components/posts";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    if (!params.handle?.startsWith("@"))
      throw new Response("Not found", { status: 404 });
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
      if (!(e instanceof ApiError && e.status === 404)) throw e;
    }
    return { detail, roadmap };
  });
export const action = ({ request }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    const path = { id: value(f, "track"), step: value(f, "step") };
    if (value(f, "intent") === "uncheck")
      await result(
        api(request).DELETE("/api/v1/tracks/{id}/roadmap/steps/{step}/check", {
          params: { path },
        }),
      );
    else
      await result(
        api(request).PUT("/api/v1/tracks/{id}/roadmap/steps/{step}/check", {
          params: { path },
        }),
      );
    return redirect(new URL(request.url).pathname, 303);
  });
export default function Roadmap() {
  const { detail: d, roadmap: r } = useLoaderData<typeof loader>(),
    a = useActionData<typeof action>();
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
      <Status error>{a && "error" in a ? a.error : null}</Status>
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
              <Form method="post">
                <input type="hidden" name="track" value={d.track?.id} />
                <input type="hidden" name="step" value={s.id} />
                <Button
                  name="intent"
                  value={s.checked_at ? "uncheck" : "check"}
                >
                  {s.checked_at ? "Mark incomplete" : "Check step"}
                </Button>
              </Form>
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
