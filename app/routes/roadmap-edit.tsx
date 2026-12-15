import { AnimatePresence, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useState } from "react";
import {
  Link,
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, ApiError, result } from "../api/http.server";
import { ownedTrack } from "../api/tracks.server";
import { ApiForm, ApiButton } from "../components/api-form";
import { SortableList } from "../components/sortable-list";
import { Button, Confirm } from "../components/ui";
import { ChevronRight, ChevronLeft, Plus, Trash2 } from "lucide-react";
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
  const back = `/@${me.handle}/${track.slug}/roadmap`;
  const [steps, setSteps] = useState(
    () =>
      roadmap?.steps?.map((s) => ({
        id: s.id!,
        title: s.title || "",
        body_md: s.body_md || "",
      })) ?? [1, 2].map((n) => ({ id: "new-" + n, title: "", body_md: "" })),
  );
  const reduced = useReducedMotion();
  const [active, setActive] = useState<string | undefined>(
    roadmap?.steps?.find((s) => !s.checked_at)?.id ?? steps[0]?.id,
  );

  function update(id: string, patch: { title?: string; body_md?: string }) {
    setSteps((current) =>
      current.map((step) => {
        if (step.id === id) {
          return { ...step, ...patch };
        }

        return step;
      }),
    );
  }

  function add() {
    const id = "new-" + crypto.randomUUID();
    setSteps([...steps, { id, title: "", body_md: "" }]);
    setActive(id);
    requestAnimationFrame(() => document.getElementById(id)?.focus());
  }
  const name = roadmap ? "Edit roadmap" : "Create roadmap";
  const submit = roadmap ? "Save roadmap" : "Create roadmap";

  return (
    <div className="plan-editor">
      <ApiForm
        refresh={false}
        success=""
        pending="Saving roadmap…"
        submit={() =>
          client.PUT("/api/v1/tracks/{id}/roadmap", {
            params: { path: { id: track.id! } },
            body: {
              version: roadmap?.version ?? 0,
              steps: steps
                .filter((step) => step.title.trim())
                .map((step) => ({
                  ...step,
                  id: step.id.startsWith("new-") ? "" : step.id,
                })),
            },
          })
        }
        onSuccess={() => navigate(back)}
      >
        <header>
          <Link to={back} aria-label="Back to roadmap">
            <ChevronLeft size={18} />
            <span>{track.title}</span>
          </Link>
          <div>
            <h1>{name}</h1>
            <small>{track.title}</small>
          </div>
          {roadmap && (
            <Confirm
              title="Delete this roadmap?"
              description={`The ${steps.length} steps and their checks are removed from ${track.title}. Your kukis stay in the track and keep their reactions and saves.`}
              trigger={
                <button type="button" aria-label="Delete roadmap">
                  <Trash2 size={17} />
                </button>
              }
            >
              <ApiButton
                variant="danger"
                action={() =>
                  client.DELETE("/api/v1/tracks/{id}/roadmap", {
                    params: { path: { id: track.id! } },
                  })
                }
                refresh={false}
                pending="Deleting…"
                onSuccess={() => navigate(back)}
              >
                Delete roadmap
              </ApiButton>
            </Confirm>
          )}
          <Button
            type="submit"
            aria-label={submit}
            variant="primary"
            disabled={!steps.length}
          >
            {roadmap ? "Save" : "Create"}
          </Button>
        </header>
        <p className="plan-help">
          <span>
            Steps in order. Open a step to paste what to learn and read.
          </span>
          <span>
            Drag the handle to reorder. Open a step to paste what to learn and
            read. Lists and links are kept.
          </span>
        </p>
        <div className="plan-steps">
          <SortableList items={steps} onChange={setSteps}>
            {(step, i) => (
              <>
                <div className="plan-step">
                  <input
                    id={step.id}
                    aria-label={"Step " + (i + 1)}
                    placeholder="Step title"
                    value={step.title}
                    maxLength={80}
                    pattern=".*\S.*"
                    required={
                      i === 0 || !!step.body_md || !step.id.startsWith("new-")
                    }
                    onChange={(e) => update(step.id, { title: e.target.value })}
                  />
                  <button
                    type="button"
                    aria-label={"Step " + (i + 1) + " notes"}
                    aria-expanded={active === step.id}
                    onClick={() =>
                      setActive(active === step.id ? undefined : step.id)
                    }
                  >
                    <ChevronRight size={16} />
                  </button>
                  <Confirm
                    title="Delete this step?"
                    description={`“${step.title || "Step " + (i + 1)}” and its text are removed. Its kukis stay in the track.`}
                    trigger={
                      <button
                        type="button"
                        aria-label={"Delete step " + (i + 1)}
                      >
                        <Trash2 size={15} />
                      </button>
                    }
                  >
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() =>
                        setSteps(steps.filter((s) => s.id !== step.id))
                      }
                    >
                      Delete step
                    </Button>
                  </Confirm>
                </div>
                <AnimatePresence initial={false}>
                  {active === step.id && (
                    <m.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: reduced ? 0 : 0.2 }}
                      style={{ overflow: "clip" }}
                    >
                      <div className="plan-notes" data-empty={!step.body_md}>
                        <RichText
                          label="Step notes"
                          value={step.body_md}
                          onChange={(body_md) => update(step.id, { body_md })}
                        />
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </SortableList>
          <div className="plan-add">
            <button type="button" onClick={add} disabled={steps.length >= 30}>
              <Plus size={16} /> Add step
            </button>
            <small>{steps.length} of 30 steps</small>
          </div>
          <footer>
            {!roadmap && (
              <small>Give the first step a title. The rest is optional.</small>
            )}
            <Link to={back}>Cancel</Link>
            <Button type="submit" variant="primary" disabled={!steps.length}>
              {submit}
            </Button>
          </footer>
        </div>
      </ApiForm>
    </div>
  );
}
