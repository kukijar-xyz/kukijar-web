import { capture } from "../analytics";
import type { Schema } from "../api/types";
import { WritingTips } from "../components/writing-tips";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Layers, ChevronDown, Route } from "lucide-react";
import { useEffect, useRef } from "react";
import {
  redirect,
  useBlocker,
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { ulid } from "ulid";
import { client, RequestError } from "../api/client";
import { page } from "../api/forms.server";
import { api, ApiError, requireViewer, result } from "../api/http.server";
import {
  Button,
  Dialog,
  EmptyState,
  Heading,
  Select,
  Stack,
  Status,
  TextLink,
} from "../components/ui";
import { ComposerFields, useUploading } from "../editor/composer-fields";
import { checkContent, emptyContent } from "../editor/content";
import { useDraft } from "../editor/use-draft";

export const meta = () => [
  { title: "Post a kuki · kukijar" },
  { name: "robots", content: "noindex" },
];

export const loader = ({ request, url }: LoaderFunctionArgs) =>
  page(async () => {
    const me = await requireViewer(request);
    const id = url.searchParams.get("draft");
    if (!id) {
      const query = new URLSearchParams(url.search);
      query.set("draft", ulid());
      throw redirect("/write?" + query);
    }

    const profile = await result(
      api(request).GET("/api/v1/users/{handle}", {
        params: { path: { handle: me.handle! } },
      }),
    );
    let draft: Schema<"Draft"> | undefined;
    try {
      draft = await result(
        api(request).GET("/api/v1/drafts/{id}", { params: { path: { id } } }),
      );
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) {
        throw error;
      }
    }
    if (draft?.status === "posted" && draft.post_id) {
      throw redirect("/p/" + draft.post_id);
    }

    return {
      id,
      me,
      tracks: profile.tracks || [],
      images: draft?.image_urls,
      existing: !!draft,
      revision: draft?.revision || 0,
      initial: {
        content: draft?.content || {
          ...emptyContent(),
          step_id: url.searchParams.get("step") || "",
        },
        track_id: draft?.track_id || url.searchParams.get("track") || null,
      },
    };
  });

const pickerStyle =
  "h-11 min-h-9 w-64 max-w-full cursor-pointer appearance-none rounded-input border-0 bg-soft py-0 pr-8 pl-8.5 text-sm leading-ui text-ellipsis text-content desktop:h-9 desktop:w-60 dark:pl-3 dark:desktop:w-auto dark:desktop:max-w-80";

export default function Write() {
  const data = useLoaderData<typeof loader>();

  return <Composer key={data.id} data={data} />;
}

function Composer({ data }: { data: Awaited<ReturnType<typeof loader>> }) {
  useEffect(() => {
    capture("composer_opened", { draft: data.existing });
  }, [data.id]);

  const draft = useDraft(
    data.id,
    data.revision,
    data.me.id || data.me.handle!,
    data.initial,
    data.images,
  );
  const { snapshot, setSnapshot } = draft;
  const content = snapshot.content;
  const navigate = useNavigate();
  const uploading = useUploading(snapshot);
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
      const { data: post } = await client
        .POST("/api/v1/drafts/{id}/post", {
          params: { path: { id: saved.id } },
          body: { revision: saved.revision },
        })
        .catch((error) => {
          if (error instanceof RequestError && error.status === 429) {
            capture("rate_limited", { limit: data.me.standing?.posts_limit });
          }
          throw error;
        });
      if (!post?.id) {
        throw new Error(
          "The server didn't confirm the post. Your draft is still here.",
        );
      }

      const chunks = content.chunks.filter((chunk) => chunk.blocks.length);
      const blocks = chunks.flatMap((chunk) =>
        chunk.blocks.map((block) => block.type),
      );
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
  const blocker = useBlocker(
    () => (draft.dirty || hasDraft()) && !draft.complete.current,
  );

  function hasDraft() {
    return (
      !!content.title?.trim() ||
      content.chunks.some((chunk) => chunk.blocks.length > 0)
    );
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
      try {
        await client.POST("/api/v1/drafts/{id}/discard", {
          params: { path: { id: draft.session.current.id } },
        });
      } catch (error) {
        if (!(error instanceof RequestError && error.status === 404)) {
          throw error;
        }
      }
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
      <section
        className="composer-card"
        aria-label="Your kuki"
        aria-busy={busy}
      >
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
                {data.tracks.map((track) => (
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
            {data.me.standing?.posts_left} of {data.me.standing?.posts_limit}{" "}
            kukis left today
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
              !draft.ready ||
              !hasBody ||
              !snapshot.track_id ||
              uploading ||
              busy
            }
            onClick={() => publish.mutate()}
          >
            {publish.isPending ? "Posting…" : "Post"}
          </Button>
        </div>
      </section>
      <span className="text-center text-caption leading-ui text-muted desktop:hidden">
        {data.me.standing?.posts_left} of {data.me.standing?.posts_limit} kukis
        left today
      </span>
      <WritingTips />
      <Status>{draft.notice}</Status>
      <Status
        error
        errorTitle={
          publish.isError
            ? "Couldn’t post your kuki"
            : "Couldn’t save your draft"
        }
      >
        {draft.storageError ||
          draft.save.error?.message ||
          publish.error?.message}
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
      {!data.tracks.length && (
        <EmptyState icon={Layers} title="No tracks here yet.">
          <TextLink to="/tracks/new">
            Create a track to post your first kuki
          </TextLink>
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
        <Button
          variant="ghost"
          disabled={busy}
          onClick={() => blocker.reset?.()}
        >
          Continue writing
        </Button>
        <Status error errorTitle="Couldn’t discard the draft">
          {discard.error?.message}
        </Status>
      </Dialog>
    </Stack>
  );
}
