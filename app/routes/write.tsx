import { WritingTips } from "../components/writing-tips";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Cookie,
  Trash2,
  Layers,
  ChevronDown,
  Route,
} from "lucide-react";
import { useRef, useState } from "react";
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
import type { Me } from "../api/types";
import {
  Button,
  Dialog,
  Heading,
  Select,
  Stack,
  Status,
  TextLink,
} from "../components/ui";
import { ImageContext } from "../editor/attachment-view";
import { ChunkEditor } from "../editor/chunk-editor";
import { checkContent, emptyContent, type Chunk } from "../editor/content";
import { useDraft } from "../editor/use-draft";

export const meta = () => [
  { title: "Post a kuki · kukijar" },
  { name: "robots", content: "noindex" },
];
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    const me = (await requireViewer(request)) as Me;
    const url = new URL(request.url);
    const id = url.searchParams.get("draft");
    if (!id) {
      url.searchParams.set("draft", ulid());
      throw redirect(url.pathname + url.search);
    }
    const profile = await result(
      api(request).GET("/api/v1/users/{handle}", {
        params: { path: { handle: me.handle! } },
      }),
    );
    let draft;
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
      revision: draft?.revision || 0,
      initial: {
        content: draft?.content || emptyContent(),
        track_id: draft?.track_id || url.searchParams.get("track") || null,
      },
    };
  });

export default function Write() {
  const data = useLoaderData<typeof loader>();
  return <Composer key={data.id} data={data} />;
}
function Composer({ data }: { data: Awaited<ReturnType<typeof loader>> }) {
  const draft = useDraft(
    data.id,
    data.revision,
    data.me.id || data.me.handle!,
    data.initial,
  );
  const { snapshot, setSnapshot } = draft;
  const content = snapshot.content;
  const navigate = useNavigate();
  const textArea = useRef<HTMLTextAreaElement>(null);
  const editorArea = useRef<HTMLDivElement>(null);
  const [images, setImages] = useState<Record<string, string>>({});
  const [activeChunk, setActiveChunk] = useState(content.chunks[0]?.id);
  const [uploading, setUploading] = useState(false);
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
      const { data: post } = await client.POST("/api/v1/drafts/{id}/post", {
        params: { path: { id: saved.id } },
        body: { revision: saved.revision },
      });
      if (!post?.id) {
        throw new Error(
          "The server didn't confirm the post. Your draft is still here.",
        );
      }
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
      draft.complete.current = true;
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
  const updateChunks = (chunks: Chunk[]) =>
    setSnapshot({ ...snapshot, content: { ...content, chunks } });
  function move(index: number, direction: number) {
    const chunks = [...content.chunks];
    [chunks[index], chunks[index + direction]] = [
      chunks[index + direction],
      chunks[index],
    ];
    updateChunks(chunks);
  }
  const saveStatus = draft.save.isPending
    ? "Saving…"
    : draft.save.isError
      ? "Not saved"
      : draft.dirty
        ? "Unsaved changes"
        : draft.save.isSuccess || data.revision
          ? "Draft saved"
          : "";
  return (
    <Stack className="composer">
      <Heading>Post a kuki</Heading>
      <section
        className="composer-card"
        aria-label="Your kuki"
        aria-busy={busy}
      >
        <fieldset disabled={busy || !draft.ready}>
          <div className="composer-track">
            <span className="composer-track-label">Track</span>
            <label className="composer-picker">
              <Layers size={14} />{" "}
              <Select
                aria-label="Track"
                value={snapshot.track_id || ""}
                onChange={(event) =>
                  setSnapshot({
                    ...snapshot,
                    track_id: event.target.value || null,
                    content: { ...content, step_id: "" },
                  })
                }
              >
                <option value="">Choose a track</option>
                {data.tracks.map((track) => (
                  <option key={track.id} value={track.id}>
                    {track.title}
                  </option>
                ))}
              </Select>
              <ChevronDown size={14} />
            </label>
            {!!steps.data?.steps?.length && (
              <label className="composer-picker">
                <Route size={14} />
                <Select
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
                      {step.title}
                    </option>
                  ))}
                </Select>
                <ChevronDown size={14} />
              </label>
            )}
            <span className="composer-save" role="status">
              {saveStatus}
            </span>
          </div>
          {steps.isFetching && <Status>Loading steps…</Status>}
          {steps.isError && (
            <Status error>
              Couldn't load the roadmap steps.{" "}
              <Button type="button" onClick={() => void steps.refetch()}>
                Retry
              </Button>
            </Status>
          )}
          <div className="composer-title-wrap">
            <textarea
              ref={textArea}
              aria-label="Title"
              placeholder="Title"
              rows={1}
              className="composer-title"
              value={content.title || ""}
              onChange={(event) => {
                const title = Array.from(
                  event.target.value.replace(/[\r\n]+/g, " "),
                )
                  .slice(0, 100)
                  .join("");
                setSnapshot({ ...snapshot, content: { ...content, title } });
                event.target.style.height = "auto";
                event.target.style.height = event.target.scrollHeight + "px";
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  editorArea.current
                    ?.querySelector<HTMLElement>('[contenteditable="true"]')
                    ?.focus();
                }
              }}
            />
            {Array.from(content.title || "").length >= 80 && (
              <span role="status">
                {100 - Array.from(content.title || "").length} left
              </span>
            )}
          </div>
          <div
            ref={editorArea}
            className={
              content.chunks.length > 1
                ? "composer-chunks composer-multiple"
                : "composer-chunks"
            }
          >
            <ImageContext.Provider value={images}>
              {content.chunks.map((chunk, index) => (
                <section
                  key={chunk.id}
                  aria-label={`Chunk ${index + 1}`}
                  className="composer-chunk"
                  data-empty={!chunk.blocks.length}

                  onFocusCapture={() => setActiveChunk(chunk.id)}
                >
                  <ChunkEditor
                    chunk={chunk}
                    active={activeChunk === chunk.id}
                    disabled={busy}
                    onUploading={setUploading}
                    onChange={(blocks) =>
                      setSnapshot((current) => ({
                        ...current,
                        content: {
                          ...current.content,
                          chunks: current.content.chunks.map((item) =>
                            item.id === chunk.id ? { ...item, blocks } : item,
                          ),
                        },
                      }))
                    }
                    onImage={(id, url) =>
                      setImages((current) => ({ ...current, [id]: url }))
                    }
                  />
                  {content.chunks.length > 1 && (
                    <div className="composer-chunk-controls">
                      <Button
                        type="button"
                        variant="ghost"
                        aria-label={`Move chunk ${index + 1} up`}
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp size={16} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        aria-label={`Move chunk ${index + 1} down`}
                        disabled={index === content.chunks.length - 1}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown size={16} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        aria-label={`Remove chunk ${index + 1}`}
                        onClick={() =>
                          updateChunks(
                            content.chunks.filter(
                              (item) => item.id !== chunk.id,
                            ),
                          )
                        }
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  )}
                </section>
              ))}
            </ImageContext.Provider>
            <Button
              type="button"
              variant="ghost"
              disabled={content.chunks.length >= 10}
              onClick={() => {
                const chunk = { id: crypto.randomUUID(), blocks: [] };
                updateChunks([...content.chunks, chunk]);
                setActiveChunk(chunk.id);
              }}
            >
              <Cookie size={20} /> Add another chunk
            </Button>
          </div>
        </fieldset>
        <div className="composer-footer">
          <span>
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
      <span className="mobile-limit desktop:hidden">
        {data.me.standing?.posts_left} of {data.me.standing?.posts_limit} kukis
        left today
      </span>
      <WritingTips />
      <Status>{draft.notice}</Status>
      <Status error>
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
        <TextLink to="/tracks/new">
          Create a track to post your first kuki
        </TextLink>
      )}
      <Dialog
        title="Keep this as a draft?"
        description="You can finish it later, on any device. If you discard it, it’s gone for good."
        open={blocker.state === "blocked"}
        onOpenChange={(open) => {
          if (!open && !busy) {
            blocker.reset?.();
          }
        }}
      >
        <Button variant="primary" disabled={busy} onClick={() => keep.mutate()}>
          {keep.isPending ? "Saving…" : "Keep draft"}
        </Button>
        <Button disabled={busy} onClick={() => blocker.reset?.()}>
          Continue writing
        </Button>
        <Button disabled={busy} onClick={() => discard.mutate()}>
          {discard.isPending ? "Discarding…" : "Discard"}
        </Button>
        <Status error>{keep.error?.message || discard.error?.message}</Status>
      </Dialog>
    </Stack>
  );
}
