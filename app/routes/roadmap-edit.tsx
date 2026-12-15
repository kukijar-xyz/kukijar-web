import { useState } from "react";
import {
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, ApiError, result } from "../api/http.server";
import { ownedTrack } from "../api/tracks.server";
import { ApiForm } from "../components/api-form";
import { SortableList } from "../components/sortable-list";
import {
  Button,
  Field,
  Heading,
  Input,
  LinkButton,
  Stack,
  Text,
} from "../components/ui";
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
      if (!(e instanceof ApiError && e.status === 404)) {
        throw e;
      }
    }
    if (roadmap?.club) {
      throw new Response("Book club chapters are managed by the host.", {
        status: 403,
      });
    }
    return { me, track, roadmap };
  });
export default function RoadmapEdit() {
  const { me, track, roadmap } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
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
      <ApiForm
        submit={() =>
          client.PUT("/api/v1/tracks/{id}/roadmap", {
            params: { path: { id: track.id! } },
            body: {
              version: roadmap?.version || 0,
              steps: steps.map((step) => ({
                ...step,
                id: step.id.startsWith("new-") ? "" : step.id,
              })),
            },
          })
        }
        refresh={false}
        onSuccess={() => navigate(`/@${me.handle}/${track.slug}/roadmap`)}
      >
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
          <Button type="submit" variant="primary">
            Save roadmap
          </Button>
          {roadmap && (
            <LinkButton to={"/tracks/" + track.id + "/roadmap/delete"}>
              Delete roadmap
            </LinkButton>
          )}
        </Stack>
      </ApiForm>
    </Stack>
  );
}
