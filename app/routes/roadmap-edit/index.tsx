import { metadata } from "../../meta";
import { AnimatePresence, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useState } from "react";
import { Link, useLoaderData, useNavigate, type LoaderFunctionArgs } from "react-router";
import { client } from "../../api/client";
import { page } from "../../api/forms.server";
import { api, ApiError, result } from "../../api/http.server";
import { ownedTrack } from "../../api/tracks.server";
import { ApiForm, ApiButton } from "../../components/api-form";
import { SortableList } from "../../components/sortable-list";
import { Button, Confirm } from "../../components/ui";
import { ChevronRight, ChevronLeft, Plus, Trash2 } from "lucide-react";
import { RichText } from "../../editor/rich-text";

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
        } catch (error) {
            if (!(error instanceof ApiError && error.status === 404)) {
                throw error;
            }
        }

        if (roadmap?.club) {
            throw new Response("Book club chapters are managed by the host.", {
                status: 403,
            });
        }

        return { me, track, roadmap };
    });

export const meta = () => metadata("Edit roadmap · kukijar");

export default function RoadmapEdit() {
    const { me, track, roadmap } = useLoaderData<typeof loader>();
    const navigate = useNavigate();
    const back = `/@${me.handle}/${track.slug}/roadmap`;

    const [steps, setSteps] = useState(
        () =>
            roadmap?.steps?.map((step) => ({
                id: step.id!,
                title: step.title || "",
                body_md: step.body_md || "",
            })) ?? [1, 2].map((number) => ({ id: "new-" + number, title: "", body_md: "" })),
    );

    const reduced = useReducedMotion();

    const [active, setActive] = useState<string | undefined>(
        roadmap?.steps?.find((step) => !step.checked_at)?.id ?? steps[0]?.id,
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
        <div className="plan-editor leading-ui">
            <ApiForm
                refresh={false}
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
                <header className="flex items-center gap-2 max-desktop:-mx-3 max-desktop:min-h-16.25 max-desktop:border-b max-desktop:border-line max-desktop:bg-subtle max-desktop:px-3.5 desktop:grid desktop:grid-cols-reads-header desktop:gap-1.5">
                    <Link
                        className="col-span-full flex items-center gap-1.5 text-sm leading-ui text-secondary max-desktop:w-8.5 max-desktop:justify-center"
                        to={back}
                        aria-label={"Back to roadmap for " + track.title}
                    >
                        <ChevronLeft size={18} />
                        <span>{track.title}</span>
                    </Link>
                    <div className="min-w-0 flex-1">
                        <h1 className="text-base leading-ui font-bold tracking-heading desktop:text-display desktop:text-ink">
                            {name}
                        </h1>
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
                <p className="plan-help mx-1 my-3 text-caption leading-normal text-muted desktop:mx-0 desktop:mt-2 desktop:mb-4.5 desktop:text-sm desktop:leading-normal">
                    <span>Steps in order. Open a step to paste what to learn and read.</span>
                    <span>
                        Drag the handle to reorder. Open a step to paste what to learn and read.
                        Lists and links are kept.
                    </span>
                </p>
                <div className="plan-steps">
                    <SortableList items={steps} onChange={setSteps}>
                        {(step, index) => (
                            <>
                                <div className="plan-step ml-8.5 flex min-h-12 items-center desktop:ml-10 desktop:min-h-11.5">
                                    <input
                                        className="min-w-0 flex-1 text-base leading-ui font-semibold desktop:text-label"
                                        id={step.id}
                                        aria-label={"Step " + (index + 1)}
                                        placeholder="Step title"
                                        value={step.title}
                                        maxLength={80}
                                        pattern=".*\S.*"
                                        required={
                                            index === 0 ||
                                            !!step.body_md ||
                                            !step.id.startsWith("new-")
                                        }
                                        onChange={(event) =>
                                            update(step.id, { title: event.target.value })
                                        }
                                    />
                                    <button
                                        type="button"
                                        aria-label={"Step " + (index + 1) + " notes"}
                                        aria-expanded={active === step.id}
                                        onClick={() =>
                                            setActive(active === step.id ? undefined : step.id)
                                        }
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                    <Confirm
                                        title="Delete this step?"
                                        description={`“${step.title || "Step " + (index + 1)}” and its text are removed. Its kukis stay in the track.`}
                                        trigger={
                                            <button
                                                type="button"
                                                aria-label={"Delete step " + (index + 1)}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        }
                                    >
                                        <Button
                                            type="button"
                                            variant="danger"
                                            onClick={() =>
                                                setSteps(
                                                    steps.filter((other) => other.id !== step.id),
                                                )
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
                                            <div
                                                className="plan-notes mr-1 mb-3.5 ml-6.5 flex min-w-0 flex-col rounded-xl border border-line desktop:mr-0 desktop:ml-12"
                                                data-empty={!step.body_md}
                                            >
                                                <RichText
                                                    label="Step notes"
                                                    value={step.body_md}
                                                    onChange={(body_md) =>
                                                        update(step.id, { body_md })
                                                    }
                                                />
                                            </div>
                                        </m.div>
                                    )}
                                </AnimatePresence>
                            </>
                        )}
                    </SortableList>
                    <div className="plan-add flex items-center justify-between px-1.5 desktop:px-1">
                        <button
                            className="flex h-12 items-center gap-2 text-sm leading-ui font-semibold desktop:h-12.5 desktop:gap-1.5"
                            type="button"
                            onClick={add}
                            disabled={steps.length >= 30}
                        >
                            <Plus size={16} /> Add step
                        </button>
                        <small className="max-desktop:absolute max-desktop:-bottom-6.5 max-desktop:left-2">
                            {steps.length} of 30 steps
                        </small>
                    </div>
                    <footer className="-mx-3 hidden items-center justify-end gap-5 rounded-b-card border-t border-line bg-subtle px-4 py-3 text-sm leading-ui font-medium desktop:flex">
                        {!roadmap && (
                            <small className="mr-auto font-normal">
                                Give the first step a title. The rest is optional.
                            </small>
                        )}
                        <Link className="text-caption font-semibold text-body" to={back}>
                            Cancel
                        </Link>
                        <Button type="submit" variant="primary" disabled={!steps.length}>
                            {submit}
                        </Button>
                    </footer>
                </div>
            </ApiForm>
        </div>
    );
}
