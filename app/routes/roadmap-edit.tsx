import { Form } from "../components/form";
import { useState } from "react";
import {
  useLoaderData,
  useActionData,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result, ApiError } from "../api/http.server";
import { ownedTrack } from "../api/tracks.server";
import { page, mutation, value } from "../api/forms.server";
import {
  Button,
  Field,
  Heading,
  Input,
  LinkButton,
  Stack,
  Status,
  Text,
} from "../components/ui";
import { SortableList } from "../components/sortable-list";
import { RichText } from "../editor/rich-text";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    const { me, track } = await ownedTrack(request, params.id!);
    let roadmap = null;
    try {
      roadmap = await result(
        api(request).GET("/api/v1/users/{handle}/tracks/{slug}/roadmap", {
          params: { path: { handle: me.handle!, slug: track.slug! } },
        }),
      );
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 404)) throw e;
    }
    if (roadmap?.club)
      throw new Response("Book club chapters are managed by the host.", {
        status: 403,
      });
    return { track, roadmap };
  });
export const action = ({ request, params }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    const { me, track } = await ownedTrack(request, params.id!);
    const ids = f.getAll("step-id").map(String),
      titles = f.getAll("title").map(String),
      bodies = f.getAll("body_md").map(String);
    await result(
      api(request).PUT("/api/v1/tracks/{id}/roadmap", {
        params: { path: { id: params.id! } },
        body: {
          version: Number(value(f, "version")),
          steps: ids.map((id, i) => ({
            id: id.startsWith("new-") ? "" : id,
            title: titles[i],
            body_md: bodies[i],
          })),
        },
      }),
    );
    return redirect(`/@${me.handle}/${track.slug}/roadmap`, 303);
  });
export default function RoadmapEdit() {
  const { track, roadmap } = useLoaderData<typeof loader>(),
    a = useActionData<typeof action>();
  const [steps, setSteps] = useState(
    () =>
      roadmap?.steps?.map((s) => ({
        id: s.id!,
        title: s.title || "",
        body_md: s.body_md || "",
      })) || [],
  );
  return (
    <Stack>
      <Heading>{roadmap ? "Edit roadmap" : "Create roadmap"}</Heading>
      <Text>
        Break the track into steps. Step notes can contain up to 2,000 visible
        characters.
      </Text>
      <Form method="post">
        <Stack>
          <input type="hidden" name="version" value={roadmap?.version || 0} />
          <SortableList items={steps} onChange={setSteps}>
            {(step, i) => (
              <Stack>
                <input type="hidden" name="step-id" value={step.id} />
                <Field id={"step-" + step.id} label={"Step " + (i + 1)}>
                  <Input
                    id={"step-" + step.id}
                    name="title"
                    value={step.title}
                    maxLength={80}
                    required
                    onChange={(e) =>
                      setSteps(
                        steps.map((x) =>
                          x.id === step.id
                            ? { ...x, title: e.target.value }
                            : x,
                        ),
                      )
                    }
                  />
                </Field>
                <RichText
                  label="Step notes"
                  name="body_md"
                  value={step.body_md}
                  onChange={(body_md) =>
                    setSteps((s) =>
                      s.map((x) => (x.id === step.id ? { ...x, body_md } : x)),
                    )
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() =>
                    setSteps(steps.filter((x) => x.id !== step.id))
                  }
                >
                  Remove step
                </Button>
              </Stack>
            )}
          </SortableList>
          <Button
            type="button"
            disabled={steps.length >= 30}
            onClick={() =>
              setSteps([
                ...steps,
                { id: "new-" + crypto.randomUUID(), title: "", body_md: "" },
              ])
            }
          >
            Add step
          </Button>
          <Status error>{a && "error" in a ? a.error : null}</Status>
          <Button type="submit" variant="primary">
            Save roadmap
          </Button>
          {roadmap && (
            <LinkButton to={"/tracks/" + track.id + "/roadmap/delete"}>
              Delete roadmap
            </LinkButton>
          )}
        </Stack>
      </Form>
    </Stack>
  );
}
