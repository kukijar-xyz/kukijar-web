import type { PostCardData } from "../api/types";
import { Check, ChevronRight, ListChecks, Pencil, Plus } from "lucide-react";
import { Link } from "react-router";
import { TrackHeader } from "../components/track-header";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, ApiError, result } from "../api/http.server";
import { ApiButton } from "../components/api-form";
import { PostContent } from "../components/post-content";
import { date, postPath } from "../components/posts";
import { LinkButton } from "../components/ui";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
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

    return { detail, roadmap };
  });

export default function Roadmap() {
  const { detail, roadmap } = useLoaderData<typeof loader>();
  const steps = roadmap?.steps ?? [];
  const done = steps.filter((s) => s.checked_at).length;
  const first = steps.find((s) => !s.checked_at);
  const editable = detail.is_owner && !roadmap?.club;
  const id = detail.track!.id!;
  const edit = "/tracks/" + id + "/roadmap/edit";

  function renderSteps() {
    if (!steps.length) {
      function renderEmptyState() {
        if (editable) {
          return (
            <>
              <h2>Plan this track as steps</h2>
              <p>
                Each step says what to learn and what to read. Paste them from a
                doc or an AI chat, then check steps off as you go.
                <span> Your kukis show up under each step.</span>
              </p>
              <LinkButton to={edit} variant="primary">
                <Plus size={16} /> Create roadmap
              </LinkButton>
              <small>Optional. A track works fine without one.</small>
            </>
          );
        }

        return <h2>No roadmap yet.</h2>;
      }

      return (
        <section className="roadmap-empty">
          <ListChecks size={20} />
          {renderEmptyState()}
        </section>
      );
    }

    return (
      <section className="roadmap-panel">
        <header>
          <div>
            <h2>Roadmap</h2>
            <span>
              {done} of {steps.length} steps done
            </span>
          </div>
          {editable && (
            <Link to={edit}>
              <Pencil size={14} />
              Edit<span> roadmap</span>
            </Link>
          )}
        </header>
        <progress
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
                key={step.id}
                id={step.id}
                data-checked={checked}
                data-quiet={checked && !posts.length}
              >
                <div className="step-check">{renderStepControl()}</div>
                <details open={step.id === first?.id}>
                  <summary>
                    <div>
                      {step.title}
                      {checked && !posts.length && (
                        <small>Checked, no kuki yet</small>
                      )}
                    </div>
                    {!!posts.length && (
                      <span>
                        🍪 {posts.length}{" "}
                        {posts.length === 1 ? "kuki" : "kukis"}
                      </span>
                    )}
                    <ChevronRight size={16} />
                  </summary>
                  <div className="step-details">
                    {step.body_html && <PostContent html={step.body_html} />}
                    {!!posts.length && <h3>Kukis on this step</h3>}
                    {posts.map((post) => (
                      <Link key={post.id} prefetch="intent" to={postPath(post)}>
                        {post.title || "Kuki"} · {date(post.created_at)}
                      </Link>
                    ))}
                    {detail.is_owner && (
                      <Link
                        className="step-write"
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
    <div className="track-page">
      <TrackHeader detail={detail} roadmap />
      {renderSteps()}
    </div>
  );
}
