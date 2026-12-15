import { Form } from "../components/form";
import {
  useLoaderData,
  useActionData,
  useFetcher,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { mutation, page, value } from "../api/forms.server";
import {
  Button,
  Card,
  Field,
  Heading,
  Input,
  Stack,
  Status,
  Textarea,
  Text,
} from "../components/ui";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    const me = await requireViewer(request);
    const profile = await result(
      api(request).GET("/api/v1/users/{handle}", {
        params: { path: { handle: me.handle! } },
      }),
    );
    const track = params.id
      ? profile.tracks?.find((t) => t.id === params.id)
      : null;
    if (params.id && !track) throw new Response("Not found", { status: 404 });
    return { track, topics: await result(api(request).GET("/api/v1/topics")) };
  });
export const action = ({ request, params }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    const me = await requireViewer(request);
    const body = {
      title: value(f, "title"),
      description: value(f, "description"),
      topics: value(f, "topics")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      ...(!params.id ? { slug: value(f, "slug") } : {}),
    };
    const track = params.id
      ? await result(
          api(request).PUT("/api/v1/tracks/{id}", {
            params: { path: { id: params.id } },
            body,
          }),
        )
      : await result(api(request).POST("/api/v1/tracks", { body }));
    return redirect(`/@${me.handle}/${track.slug}`, 303);
  });
export default function TrackForm() {
  const { track } = useLoaderData<typeof loader>(),
    a = useActionData<typeof action>(),
    check = useFetcher<{ available?: boolean; message?: string }>();
  return (
    <Stack>
      <Heading>{track ? "Edit track" : "New track"}</Heading>
      <Text>A track is one thing you’re learning or building.</Text>
      <Card>
        <Form method="post">
          <Stack>
            <Field id="title" label="What are you learning or building?">
              <Input
                id="title"
                name="title"
                defaultValue={track?.title}
                required
                maxLength={80}
              />
            </Field>
            {!track && (
              <Field
                id="slug"
                label="Link"
                help={
                  check.data?.message ||
                  (check.data?.available
                    ? "Available"
                    : "Leave empty to use the track name.")
                }
              >
                <Input
                  id="slug"
                  name="slug"
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  onBlur={(e) => {
                    if (e.target.value)
                      void check.load(
                        "/checks/slug?value=" +
                          encodeURIComponent(e.target.value),
                      );
                  }}
                />
              </Field>
            )}
            <Field id="description" label="Description">
              <Textarea
                id="description"
                name="description"
                maxLength={200}
                defaultValue={track?.description}
              />
            </Field>
            <Field
              id="topics"
              label="Topics"
              help="Up to 3 topics, separated by commas."
            >
              <Input
                id="topics"
                name="topics"
                defaultValue={track?.topics?.join(", ")}
              />
            </Field>
            <Status error>{a && "error" in a ? a.error : null}</Status>
            <Button type="submit" variant="primary">
              {track ? "Save changes" : "Create track"}
            </Button>
          </Stack>
        </Form>
      </Card>
    </Stack>
  );
}
