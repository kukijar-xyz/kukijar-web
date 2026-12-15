import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { ApiForm } from "../components/api-form";
import {
  Button,
  Card,
  Field,
  Heading,
  Input,
  Stack,
  Text,
  Textarea,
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
    if (params.id && !track) {
      throw new Response("Not found", { status: 404 });
    }
    return {
      me,
      track,
      topics: await result(api(request).GET("/api/v1/topics")),
    };
  });
export default function TrackForm() {
  const { me, track } = useLoaderData<typeof loader>();
  const [slug, setSlug] = useState("");
  const check = useQuery({
    queryKey: ["slug", slug],
    enabled: Boolean(slug),
    retry: false,
    queryFn: async ({ signal }) => {
      const { data } = await client.GET("/api/v1/slugs/{slug}", {
        params: { path: { slug } },
        signal,
      });
      return data!;
    },
  });
  const navigate = useNavigate();
  const submit = track
    ? (form: FormData) =>
        client.PUT("/api/v1/tracks/{id}", {
          params: { path: { id: track.id! } },
          body: trackFields(form),
        })
    : (form: FormData) =>
        client.POST("/api/v1/tracks", {
          body: { ...trackFields(form), slug: String(form.get("slug") || "") },
        });
  return (
    <Stack>
      <Heading>{track ? "Edit track" : "New track"}</Heading>
      <Text>A track is one thing you’re learning or building.</Text>
      <Card>
        <ApiForm
          submit={submit}
          refresh={false}
          onSuccess={({ data }) => navigate(`/@${me.handle}/${data!.slug}`)}
        >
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
                  check.error?.message ||
                  (check.isFetching ? "Checking…" : "") ||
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
                  onBlur={(event) => setSlug(event.target.value)}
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
            <Button type="submit" variant="primary">
              {track ? "Save changes" : "Create track"}
            </Button>
          </Stack>
        </ApiForm>
      </Card>
    </Stack>
  );
}

function trackFields(form: FormData) {
  return {
    title: String(form.get("title") || ""),
    description: String(form.get("description") || ""),
    topics: String(form.get("topics") || "")
      .split(",")
      .map((topic) => topic.trim())
      .filter(Boolean),
  };
}
