import { useMutation, useQuery } from "@tanstack/react-query";
import { Layers, ChevronDown, Route } from "lucide-react";
import { useEffect, useRef } from "react";
import {
    Navigate,
    redirect,
    useBlocker,
    useLoaderData,
    useLocation,
    useNavigate,
    type ClientLoaderFunctionArgs,
    type LoaderFunctionArgs,
} from "react-router";
import { ulid } from "ulid";
import { capture } from "../../analytics";
import { client } from "../../api/client";
import { page } from "../../api/forms.server";
import { api, ApiError, cookie, result } from "../../api/http.server";
import type { Me, Schema } from "../../api/types";
import {
    Button,
    Dialog,
    EmptyState,
    Heading,
    Select,
    Stack,
    Status,
    TextLink,
} from "../../components/ui";
import { WritingTips } from "../../components/writing-tips";
import { useViewer } from "../../context";
import { ComposerFields, useUploading } from "../../editor/composer-fields";
import { checkContent } from "../../editor/content";
import { useDraft } from "../../editor/use-draft";
import { discardDraft, postDraft } from "./api/drafts";
import { composerData } from "./utils/composer-data";

export const meta = () => [
    { title: "Post a kuki · kukijar" },
    { name: "robots", content: "noindex" },
];

export const loader = ({ request, url }: LoaderFunctionArgs) =>
    page(async () => {
        if (!cookie(request, "kk_at")) {
            throw redirect("/login?next=" + encodeURIComponent(url.pathname + url.search));
        }

        const id = url.searchParams.get("draft");
        let draft: Schema<"Draft"> | undefined;

        if (id) {
            try {
                draft = await result(
                    api(request).GET("/api/v1/drafts/{id}", { params: { path: { id } } }),
                );
            } catch (error) {
                if (!(error instanceof ApiError && error.status === 404)) {
                    throw error;
                }
            }
        }

        if (draft?.status === "posted" && draft.post_id) {
            throw redirect("/p/" + draft.post_id);
        }

        return composerData(url, id || ulid(), draft);
    });

// A new draft opened in the browser needs no server round trip.
export const clientLoader = ({ url, serverLoader }: ClientLoaderFunctionArgs) =>
    url.searchParams.get("draft") ? serverLoader<typeof loader>() : composerData(url, ulid());

export default function Write() {
    const data = useLoaderData<typeof clientLoader>();

    const me = useViewer();
    const location = useLocation();

    if (!me) {
        return (
            <Navigate
                replace
                to={"/login?next=" + encodeURIComponent(location.pathname + location.search)}
            />
        );
    }

    return <Composer key={data.id} data={data} me={me} />;
}

// The key in Write starts a new composer for each draft.
const pickerStyle =
    "h-11 min-h-9 w-64 max-w-full cursor-pointer appearance-none rounded-input border-0 bg-soft py-0 pr-8 pl-8.5 text-sm leading-ui text-ellipsis text-content desktop:h-9 desktop:w-60 dark:pl-3 dark:desktop:w-auto dark:desktop:max-w-80";

function Composer({ data, me }: { data: ReturnType<typeof composerData>; me: Me }) {
    useEffect(() => {
        capture("composer_opened", { draft: data.existing });
        // Keep the new draft's id in the URL, so a reload reopens the same draft.
        const url = new URL(window.location.href);

        if (url.searchParams.get("draft") !== data.id) {
            url.searchParams.set("draft", data.id);
            window.history.replaceState(window.history.state, "", url);
        }
    }, [data.id]);

    const draft = useDraft(data.id, data.revision, me.id || me.handle!, data.initial, data.images);
    const { snapshot, setSnapshot } = draft;
    const content = snapshot.content;
    const navigate = useNavigate();
    const uploading = useUploading(snapshot);
    const tracks = me.tracks || [];

    const steps = useQuery({
        queryKey: ["track-steps", snapshot.track_id],
        enabled: !!snapshot.track_id,
        queryFn: async () =>
            (
                await client.GET("/api/v1/tracks/{id}/steps", {
                    params: { path: { id: snapshot.track_id! } },
                })
            ).data!,
    });

    const needsDefault = useRef(!data.revision && !content.step_id);

    useEffect(() => {
        if (!draft.ready || !steps.data || !needsDefault.current) {
            return;
        }

        needsDefault.current = false;
        const step = steps.data.selected;

        if (step && !content.step_id && !draft.notice) {
            setSnapshot((current) => ({
                ...current,
                content: { ...current.content, step_id: step },
            }));
        }
    }, [steps.data, draft.ready, draft.notice, content.step_id, setSnapshot]);

    const publish = useMutation({
        retry: false,
        networkMode: "always",
        mutationFn: async () => {
            const invalid = checkContent(content);

            if (invalid) {
                throw new Error(invalid);
            }

            if (!snapshot.track_id) {
                throw new Error("Choose a track first.");
            }

            const saved = await draft.save.mutateAsync(snapshot);
            const post = await postDraft(saved.id, saved.revision, me.standing?.posts_limit);

            const chunks = content.chunks.filter((chunk) => chunk.blocks.length);
            const blocks = chunks.flatMap((chunk) => chunk.blocks.map((block) => block.type));
            let update;

            if ("kukis_count" in post && typeof post.kukis_count === "number") {
                update = { kukis_count: post.kukis_count };
            }

            capture("kuki_posted", {
                kuki_id: post.id,
                track_id: snapshot.track_id,
                club: steps.data?.club,
                chunk_count: chunks.length,
                has_code: blocks.includes("code"),
                has_image: blocks.includes("picture"),
                has_math: blocks.includes("formula"),
                has_diagram: blocks.includes("diagram"),
                $set: update,
            });

            draft.finish();
            await navigate("/p/" + post.id);
        },
    });

    const blocker = useBlocker(() => (draft.dirty || hasDraft()) && !draft.complete.current);

    function hasDraft() {
        return !!content.title?.trim() || content.chunks.some((chunk) => chunk.blocks.length > 0);
    }

    const keep = useMutation({
        mutationFn: async () => {
            await draft.save.mutateAsync(snapshot);
            draft.finish();
            blocker.proceed?.();
        },
    });

    const discard = useMutation({
        scope: { id: `draft:${data.id}` },
        retry: false,
        networkMode: "always",
        mutationFn: async () => {
            await discardDraft(draft.session.current.id);
            draft.finish();
            blocker.proceed?.();
        },
    });

    const hasBody = content.chunks.some((chunk) =>
        chunk.blocks.some((block) =>
            (block.md || block.text || block.tex || block.image_id || "").trim(),
        ),
    );

    const busy = publish.isPending || keep.isPending || discard.isPending;

    let saveStatus;

    if (draft.save.isPending) {
        saveStatus = "Saving…";
    } else if (draft.dirty || draft.save.isError) {
        saveStatus = "Unsaved changes";
    } else if (draft.save.isSuccess || data.revision) {
        saveStatus = "Draft saved";
    } else {
        saveStatus = "";
    }

    return (
        <Stack className="composer gap-3 desktop:gap-5">
            <Heading>Post a kuki</Heading>
            <section className="composer-card" aria-label="Your kuki" aria-busy={busy}>
                <fieldset className="min-w-0" disabled={busy || !draft.ready}>
                    <div className="composer-track">
                        <span className="composer-track-label hidden text-caption leading-ui text-muted dark:desktop:inline">
                            Track
                        </span>
                        <label className="composer-picker relative inline-flex min-w-0 max-w-full">
                            <Layers
                                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-secondary dark:hidden"
                                size={14}
                            />{" "}
                            <Select
                                className={pickerStyle + " font-semibold"}
                                aria-label="Track"
                                value={snapshot.track_id || ""}
                                onChange={(event) => {
                                    needsDefault.current = true;

                                    setSnapshot({
                                        ...snapshot,
                                        track_id: event.target.value || null,
                                        content: { ...content, step_id: "" },
                                    });
                                }}
                            >
                                <option value="">Choose a track</option>
                                {tracks.map((track) => (
                                    <option key={track.id} value={track.id}>
                                        {track.title}
                                    </option>
                                ))}
                            </Select>
                            <ChevronDown
                                className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-secondary"
                                size={14}
                            />
                        </label>
                        {!!steps.data?.steps?.length && (
                            <label className="composer-picker relative inline-flex min-w-0 max-w-full">
                                <Route
                                    className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-secondary dark:hidden"
                                    size={14}
                                />
                                <Select
                                    className={pickerStyle + " font-medium"}
                                    aria-label="Roadmap step (optional)"
                                    value={content.step_id || ""}
                                    onChange={(event) =>
                                        setSnapshot({
                                            ...snapshot,
                                            content: { ...content, step_id: event.target.value },
                                        })
                                    }
                                >
                                    <option value="">
                                        {steps.data.club ? "Choose a chapter" : "No step"}
                                    </option>
                                    {steps.data.steps.map((step) => (
                                        <option key={step.id} value={step.id}>
                                            {step.checked_at ? "✓ " : ""}
                                            {step.title}
                                        </option>
                                    ))}
                                </Select>
                                <ChevronDown
                                    className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-secondary"
                                    size={14}
                                />
                            </label>
                        )}
                        <span
                            className="composer-save text-caption text-muted max-desktop:pointer-events-none max-desktop:fixed max-desktop:left-20 max-desktop:top-0 max-desktop:right-25 max-desktop:z-11 max-desktop:grid max-desktop:h-16.25 max-desktop:place-items-center max-desktop:leading-ui"
                            role="status"
                        >
                            {saveStatus}
                        </span>
                    </div>
                    {steps.isFetching && <Status>Loading steps…</Status>}
                    {steps.isError && (
                        <>
                            <Status error>Couldn’t load the roadmap steps.</Status>
                            <Button type="button" onClick={() => void steps.refetch()}>
                                Retry
                            </Button>
                        </>
                    )}
                    <ComposerFields
                        images={draft.images}
                        setImages={draft.setImages}
                        snapshot={snapshot}
                        setSnapshot={setSnapshot}
                        busy={busy}
                    />
                </fieldset>
                <div className="composer-footer">
                    <span className="hidden flex-1 text-caption text-muted desktop:block">
                        {me.standing?.posts_left} of {me.standing?.posts_limit} kukis left today
                    </span>
                    <Button
                        variant="ghost"
                        onClick={() => void navigate("/drafts")}
                        disabled={busy}
                    >
                        Close
                    </Button>

                    <Button
                        variant="primary"
                        disabled={
                            !draft.ready || !hasBody || !snapshot.track_id || uploading || busy
                        }
                        onClick={() => publish.mutate()}
                    >
                        {publish.isPending ? "Posting…" : "Post"}
                    </Button>
                </div>
            </section>
            <span className="text-center text-caption leading-ui text-muted desktop:hidden">
                {me.standing?.posts_left} of {me.standing?.posts_limit} kukis left today
            </span>
            <WritingTips />
            <Status>{draft.notice}</Status>
            <Status
                error
                errorTitle={
                    publish.isError ? "Couldn’t post your kuki" : "Couldn’t save your draft"
                }
            >
                {draft.storageError || draft.save.error?.message || publish.error?.message}
            </Status>
            {draft.save.isError && (
                <Button
                    disabled={draft.save.isPending}
                    onClick={() => {
                        if (draft.session.current.deleted) {
                            draft.session.current = {
                                id: ulid(),
                                revision: 0,
                                deleted: false,
                            };
                        }

                        draft.save.mutate(snapshot);
                    }}
                >
                    {draft.session.current.deleted ? "Save a new copy" : "Retry save"}
                </Button>
            )}
            {!tracks.length && (
                <EmptyState icon={Layers} title="No tracks here yet.">
                    <TextLink to="/tracks/new">Create a track to post your first kuki</TextLink>
                </EmptyState>
            )}
            <Dialog
                sheet
                className="draft-confirm"
                title="Keep this as a draft?"
                description="You can finish it later, on any device. If you discard it, it’s gone for good."
                open={blocker.state === "blocked"}
                onOpenChange={(open) => {
                    if (!open && !busy) {
                        blocker.reset?.();
                    }
                }}
            >
                <Button
                    variant="primary"
                    disabled={busy || uploading}
                    onClick={() => keep.mutate()}
                >
                    {keep.isPending ? "Saving…" : "Keep draft"}
                </Button>
                <Button disabled={busy} onClick={() => discard.mutate()}>
                    {discard.isPending ? "Discarding…" : "Discard"}
                </Button>
                <Button variant="ghost" disabled={busy} onClick={() => blocker.reset?.()}>
                    Continue writing
                </Button>
                <Status error errorTitle="Couldn’t discard the draft">
                    {discard.error?.message}
                </Status>
            </Dialog>
        </Stack>
    );
}
