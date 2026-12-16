import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { ChevronLeft, ChevronRight, BookOpen, Plus } from "lucide-react";
import { date, Pagination, PostCard } from "../components/posts";
import { LinkButton } from "../components/ui";
import { page } from "../api/forms.server";
import { api, result } from "../api/http.server";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(() =>
    result(
      api(request).GET("/api/v1/reads/{slug}/chapters/{n}", {
        params: {
          path: { slug: params.slug!, n: Number(params.n) },
          query: {
            cursor:
              new URL(request.url).searchParams.get("cursor") || undefined,
          },
        },
      }),
    ),
  );

export default function Chapter() {
  const {
    read,
    chapter,
    step_id,
    items,
    prev_chapter: prev,
    next_chapter: next,
    next: cursor,
  } = useLoaderData<typeof loader>();
  const path = "/reads/" + read?.slug;
  const upcoming = !chapter?.open;
  const current = chapter?.n === read?.current;
  const start = date(chapter?.opens_on);

  let end;
  if (next?.opens_on) {
    end = Date.parse(next.opens_on) - 86400000;
  } else {
    end = Date.parse(read?.ends_on ?? "");
  }

  const total = chapter?.kukis ?? items?.length ?? 0;
  const readers =
    chapter?.readers ?? new Set(items?.map((p) => p.author?.handle)).size;
  const range = start + (end ? " to " + date(new Date(end).toISOString()) : "");

  function renderPosts() {
    if (!items?.length) {
      return (
        <section className="roadmap-empty">
          <BookOpen />
          <h2>No kukis on {chapter?.title} yet</h2>
          <p>
            {upcoming && "The club starts this chapter on " + start + ". "}
            Members post what they learn here as they read.
          </p>
        </section>
      );
    }

    return (
      <small>Newest first. Each kuki lives on its member’s own track.</small>
    );
  }

  return (
    <div className="chapter-page">
      <Link prefetch="intent" to={path} className="club-back">
        <ChevronLeft size={18} />
        {read?.title}
      </Link>
      <header>
        <div>
          Chapter {chapter?.n} of {read?.chapters}
          {current && !upcoming && <strong> · This week</strong>}
          {upcoming && <strong> · Up next</strong>}
          <span>, {range}</span>
        </div>
        <h1>{chapter?.title}</h1>
        <p>
          <span>
            {range}
            {!upcoming && " · "}
          </span>
          {!upcoming && (
            <>
              {total} {total === 1 ? "kuki" : "kukis"} from {readers}{" "}
              {readers === 1 ? "member" : "members"}
            </>
          )}
        </p>
        {step_id && read?.track?.id && !upcoming && (
          <LinkButton
            variant="primary"
            to={
              "/write?" +
              new URLSearchParams({ track: read.track.id, step: step_id })
            }
          >
            <Plus size={16} />
            Post a kuki to this chapter
          </LinkButton>
        )}
        <nav>
          {prev && (
            <Link prefetch="intent" to={path + "/" + prev.n}>
              <ChevronLeft size={15} />
              Chapter {prev.n}
            </Link>
          )}
          {next && (
            <Link prefetch="intent" to={path + "/" + next.n}>
              Chapter {next.n}
              <ChevronRight size={15} />
            </Link>
          )}
        </nav>
      </header>
      {items?.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}
      {renderPosts()}
      <Pagination next={cursor} />
    </div>
  );
}
