import { metadata } from "../meta";
import type { PostCardData } from "../api/types";
import { Check, ChevronRight, ListChecks, Pencil, Plus } from "lucide-react";
import { Link } from "react-router";
import { TrackHeader } from "../components/track-header";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { appOrigin, api, ApiError, result } from "../api/http.server";
import { ApiButton } from "../components/api-form";
import { PostContent } from "../components/post-content";
import { date, postPath } from "../components/posts";
import { LinkButton } from "../components/ui";

export const loader = ({ request, params, url }: LoaderFunctionArgs) =>
  page(async () => {
    if (!params.handle?.startsWith("@")) {
      throw new Response("Not found", { status: 404 });
    }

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
      if (!(e instanceof ApiError && e.status === 404)) {
        throw e;
      }
    }

    return {
      detail,
      roadmap,
      url: appOrigin(request) + url.pathname,
    };
  });

export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    "Roadmap · " +
      [
        data?.detail.track?.title || "Track",
        data?.detail.owner?.name,
        "kukijar",
      ]
        .filter(Boolean)
        .join(" · "),
    data?.detail.track?.description,
    data?.url,
    {
      noindex: data?.detail.indexable === false,
      rss: data?.url.replace(/\/roadmap$/, "/rss.xml"),
    },
  );

export default function Roadmap() {
  const { detail, roadmap } = useLoaderData<typeof loader>();
  const steps = roadmap?.steps ?? [];
  const done = steps.filter((s) => s.checked_at).length;
  const first = steps.find((s) => !s.checked_at);
  const editable = detail.is_owner && !detail.club && !roadmap?.club;
  const id = detail.track!.id!;
  const edit = "/tracks/" + id + "/roadmap/edit";

  let emptyTitle = "No roadmap yet.";
  if (editable) {
    emptyTitle = "Plan this track as steps";
  }

  function renderSteps() {
    if (!steps.length) {
      return (
        <section className="roadmap-empty flex flex-col items-center gap-2.5 rounded-card border border-dashed border-line-strong bg-subtle px-5 py-7 text-center dark:border-line-dashed desktop:gap-2 desktop:px-7 desktop:py-8">
          <ListChecks
            className="box-content rounded-full bg-soft p-2.25 text-body"
            size={22}
            aria-hidden
          />
          <h2 className="text-base leading-ui font-bold desktop:text-subtitle">
            {emptyTitle}
          </h2>
          {editable && (
            <>
              <p className="max-w-115 text-sm leading-intro text-muted desktop:leading-excerpt">
                Each step says what to learn and what to read. Paste them from a
                doc or an AI chat, then check steps off as you go.
                <span className="max-desktop:hidden">
                  {" "}
                  Your kukis show up under each step.
                </span>
              </p>
              <LinkButton
                to={edit}
                variant="primary"
                className="mt-1 w-full rounded-input px-0 leading-ui desktop:w-auto desktop:rounded-button desktop:px-3.5 desktop:text-caption"
              >
                <Plus size={16} /> Create roadmap
              </LinkButton>
              <small className="text-caption text-muted">
                Optional. A track works fine without one.
              </small>
            </>
          )}
        </section>
      );
    }

    return (
      <section className="roadmap-panel">
        <header className="flex items-center justify-between">
          <div className="desktop:flex desktop:items-center desktop:gap-3">
            <h2 className="text-lg leading-ui font-bold">Roadmap</h2>
            <span>
              {done} of {steps.length} steps done
            </span>
          </div>
          {editable && (
            <Link
              className="flex min-h-7.5 items-center gap-1.5 text-caption font-semibold max-desktop:text-body desktop:text-sm desktop:leading-ui desktop:font-medium"
              to={edit}
            >
              <Pencil size={14} />
              Edit<span> roadmap</span>
            </Link>
          )}
        </header>
        <progress
          className="mt-3 mb-2.5 block h-1.5 w-full appearance-none overflow-hidden rounded-md border-0 bg-soft accent-ink"
          aria-label="Roadmap progress"
          value={done}
          max={steps.length}
        />
        <ol>
          {steps.map((step) => {
            const path = { id, step: step.id! };
            const checked = !!step.checked_at;
            const posts: PostCardData[] = step.kukis ?? [];

            function renderStepControl() {
              if (editable) {
                if (checked) {
                  return (
                    <ApiButton
                      aria-label={"Mark incomplete: " + step.title}
                      pending="…"
                      action={() =>
                        client.DELETE(
                          "/api/v1/tracks/{id}/roadmap/steps/{step}/check",
                          { params: { path } },
                        )
                      }
                    >
                      <Check size={14} />
                    </ApiButton>
                  );
                }

                return (
                  <ApiButton
                    aria-label={"Check step: " + step.title}
                    pending="…"
                    action={() =>
                      client.PUT(
                        "/api/v1/tracks/{id}/roadmap/steps/{step}/check",
                        { params: { path } },
                      )
                    }
                  />
                );
              }

              return (
                <span
                  aria-label={checked ? "Completed" : "Incomplete"}
                  role="img"
                >
                  {checked && <Check size={14} />}
                </span>
              );
            }

            return (
              <li
                className="relative pl-9.5"
                key={step.id}
                id={step.id}
                data-checked={checked}
                data-quiet={checked && !posts.length}
              >
                <div className="step-check absolute top-4.5 left-0.25 flex items-center desktop:top-3.75 desktop:left-0.75">
                  {renderStepControl()}
                </div>
                <details open={step.id === first?.id}>
                  <summary className="flex min-h-14.5 cursor-pointer list-none items-center gap-2 py-2.25 text-label leading-summary font-semibold desktop:min-h-12.5 desktop:gap-2.5 desktop:py-2">
                    <div className="flex-1">
                      {step.title}
                      {checked && !posts.length && (
                        <small className="mt-0.75 block text-xs leading-ui font-normal text-muted">
                          Checked, no kuki yet
                        </small>
                      )}
                    </div>
                    {!!posts.length && (
                      <span>
                        🍪 {posts.length}{" "}
                        {posts.length === 1 ? "kuki" : "kukis"}
                      </span>
                    )}
                    <ChevronRight className="flex-none text-faint" size={16} />
                  </summary>
                  <div className="step-details flex flex-col gap-2 pt-1 pb-3 text-sm leading-normal">
                    {step.body_html && <PostContent html={step.body_html} />}
                    {!!posts.length && (
                      <h3 className="mt-3 text-xs leading-ui font-bold tracking-eyebrow text-body uppercase">
                        Kukis on this step
                      </h3>
                    )}
                    {posts.map((post) => (
                      <Link
                        className="underline underline-offset-2"
                        key={post.id}
                        prefetch="intent"
                        to={postPath(post)}
                      >
                        {post.title || "Kuki"} · {date(post.created_at)}
                      </Link>
                    ))}
                    {detail.is_owner && (
                      <Link
                        className="flex min-h-7.5 items-center gap-1.5 text-sm leading-ui font-medium"
                        to={
                          "/write?" +
                          new URLSearchParams({ track: id, step: step.id! })
                        }
                      >
                        <Plus size={14} /> Post a kuki to this step
                      </Link>
                    )}
                    {!step.body_html && !posts.length && !detail.is_owner && (
                      <small>No kukis yet.</small>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  return (
    <div className="track-page flex flex-col gap-3 leading-ui wrap-anywhere desktop:gap-4">
      <TrackHeader detail={detail} roadmap />
      {renderSteps()}
    </div>
  );
}
