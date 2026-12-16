import { capture, isPageView } from "../analytics.server";
import { SearchIcon } from "lucide-react";
import { DomUtils, parseDocument } from "htmlparser2";
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { FollowButton } from "../components/follow-button";
import { Activity, relativeDate } from "../components/posts";
import { RailSearch } from "../components/shell";
import { EmptyState, TabLink, Avatar, TextLink } from "../components/ui";
import { metadata } from "../meta";

const resultSection = "flex flex-col gap-2 desktop:gap-2.5";
const resultHeading =
  "text-xs leading-ui font-semibold tracking-eyebrow text-muted uppercase max-desktop:mx-1 desktop:text-caption";
const resultCard =
  "flex rounded-tile border border-line bg-card px-3.5 py-3 text-label desktop:rounded-card desktop:py-3.5";
const resultTag =
  "min-w-0 truncate rounded-md bg-soft px-2 text-xs leading-6 font-semibold text-body";
const resultDetail = "block text-caption text-muted";

const filters = {
  "": "All",
  tracks: "Tracks",
  kukis: "Kukis",
  people: "People",
  topics: "Topics",
};

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    const me = await requireViewer(request);
    const params = new URL(request.url).searchParams;
    const q = (params.get("q") || "").trim();
    const type = (params.get("type") || "") as keyof typeof filters;
    const { kukis, ...results } = await result(
      api(request).GET("/api/v1/search", {
        params: { query: { q, type: type || undefined } },
      }),
    );

    if (q && isPageView(request) && Object.hasOwn(filters, type)) {
      capture(me.id, "search_performed", {
        kind: type,
        result_count:
          (kukis?.length || 0) +
          (results.people?.length || 0) +
          (results.topics?.length || 0) +
          (results.tracks?.length || 0),
      });
    }

    return {
      q,
      type,
      ...results,
      kukis: kukis?.map(({ html, ...post }) => ({
        ...post,
        excerpt: DomUtils.innerText(parseDocument(html || "").children).trim(),
      })),
    };
  });

export const meta = () =>
  metadata("Search · kukijar", "Search tracks, topics, people.");

function Match({ text = "", query }: { text?: string; query: string }) {
  const start = text.toLowerCase().indexOf(query.toLowerCase());
  if (!query || start < 0) {
    return text;
  }

  const end = start + query.length;

  return (
    <>
      {text.slice(0, start)}
      <mark>{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  );
}

export default function Search() {
  const {
    q,
    type,
    tracks = [],
    people = [],
    topics = [],
    kukis = [],
    suggest = [],
  } = useLoaderData<typeof loader>();
  const url = (value: string) =>
    "?" + new URLSearchParams(value ? { q, type: value } : { q });
  const empty =
    !tracks.length && !topics.length && !kukis.length && !people.length;

  let searchTitle = "Search tracks, topics, people and kukis";
  if (q) {
    searchTitle = `Nothing matches “${q}”`;
  }

  function sectionTitle(kind: "people" | "tracks" | "kukis") {
    return (
      <div className="flex items-center justify-between">
        <h2 className={resultHeading}>{filters[kind]}</h2>
        {!type && (
          <TextLink
            className="text-sm leading-ui font-medium max-desktop:hidden"
            to={url(kind)}
          >
            All {kind}
          </TextLink>
        )}
      </div>
    );
  }

  return (
    <section className="search-page flex flex-col gap-4.5 leading-ui wrap-anywhere desktop:gap-5">
      <h1 className="text-display font-bold tracking-heading max-desktop:sr-only">
        {q ? `Results for “${q}”` : "Search"}
      </h1>
      <header className="border-b border-line max-desktop:-mx-3 max-desktop:-mb-1 max-desktop:bg-subtle">
        <div className="discovery-search flex items-center gap-1 full:hidden max-desktop:pt-2.5 max-desktop:pr-2 max-desktop:pb-1 max-desktop:pl-3 desktop:mb-3.5">
          <RailSearch />
          <Link className="px-2 text-label font-medium" to="/explore">
            Cancel
          </Link>
        </div>
        <nav
          className="flex gap-5 overflow-x-auto max-desktop:px-4 desktop:gap-5.5"
          aria-label="Result type"
        >
          {Object.entries(filters).map(([value, label]) => (
            <TabLink
              className="flex h-10.75 items-center border-b-2 border-transparent px-0.5 text-label font-semibold text-muted desktop:h-11"
              key={value}
              aria-current={type === value ? "page" : undefined}
              to={url(value)}
            >
              {label}
            </TabLink>
          ))}
        </nav>
        <p className="mt-2.75 mb-2.5 text-caption text-muted max-desktop:hidden">
          Best match first · tracks ranked by effort, not popularity
        </p>
      </header>
      {empty && (
        <EmptyState icon={SearchIcon} role="status" title={searchTitle}>
          {q && <p>Try a shorter word or the broader subject.</p>}
          {suggest.map((topic) => (
            <Link
              key={topic.slug}
              to={"?" + new URLSearchParams({ q: topic.name || "" })}
            >
              {topic.name}
            </Link>
          ))}
          <TextLink to="/explore">Browse all topics in Explore</TextLink>
        </EmptyState>
      )}
      {!!topics.length && (
        <section className={resultSection}>
          <h2 className={resultHeading}>Topics</h2>
          <div className="flex flex-wrap gap-2 max-desktop:flex-col desktop:gap-2.5">
            {topics.map((topic) => (
              <Link
                className="flex min-h-18.5 items-center gap-2.5 rounded-tile border border-line bg-card px-3.5 py-2 text-label desktop:min-h-15.5 desktop:px-4 desktop:py-3"
                key={topic.slug}
                to={"/t/" + topic.slug}
              >
                <span
                  className="grid size-7.5 flex-none place-items-center rounded-input bg-soft font-semibold desktop:size-8"
                  aria-hidden="true"
                >
                  #
                </span>
                <div>
                  <strong className="font-semibold">
                    <Match text={topic.name} query={q} />
                  </strong>
                  <small className={resultDetail}>
                    {topic.learners} learning this
                  </small>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
      {!!tracks.length && (
        <section className={resultSection}>
          {sectionTitle("tracks")}
          <div className="result-tracks flex flex-col text-label max-desktop:gap-2 desktop:rounded-card desktop:border desktop:border-line desktop:bg-card">
            {tracks.map((track) => (
              <article
                className="grid grid-cols-search-mobile items-start gap-x-2.5 gap-y-2 px-3.5 py-3 max-desktop:rounded-tile max-desktop:border max-desktop:border-line max-desktop:bg-card desktop:grid-cols-search-track desktop:items-center desktop:gap-x-4 desktop:gap-y-1.75 desktop:border-t desktop:border-line-soft desktop:px-5 desktop:py-4 first:border-t-transparent"
                key={track.id}
              >
                <Avatar person={track.owner} />
                <div className="col-start-2">
                  <h3 className="mb-0.5 text-base leading-title font-bold desktop:mb-2 desktop:text-subtitle desktop:leading-ui">
                    <Link
                      prefetch="intent"
                      to={`/@${track.owner?.handle}/${track.slug}`}
                    >
                      <Match text={track.title} query={q} />
                    </Link>
                  </h3>
                  <small className={resultDetail}>
                    <span className="max-desktop:hidden">by </span>
                    {track.owner?.name} ·{" "}
                    <span className="inline-block capitalize">
                      {track.status}
                    </span>
                    <span className="desktop:hidden">
                      {" "}
                      · {track.posts} {track.posts === 1 ? "kuki" : "kukis"}
                    </span>
                  </small>
                </div>
                {!!track.topics?.length && (
                  <div className="flex min-w-0 gap-1.5 max-desktop:col-span-full max-desktop:flex-wrap desktop:col-start-2">
                    {track.topics.map((topic) => (
                      <span className={resultTag} key={topic} title={topic}>
                        {topic}
                      </span>
                    ))}
                  </div>
                )}
                <div className="discovery-activity col-start-3 row-span-2 row-start-1 max-desktop:hidden text-xs leading-ui text-secondary">
                  <Activity weeks={track.activity?.weeks} />
                  <small className="mt-1.25 block text-xs leading-ui text-muted">
                    {track.posts} {track.posts === 1 ? "kuki" : "kukis"} on this
                    track
                  </small>
                </div>
                {!track.mine && (
                  <div className="discovery-follow max-desktop:col-span-full desktop:col-start-4 desktop:row-span-2 desktop:row-start-1 desktop:w-34">
                    <FollowButton
                      author={track.owner}
                      id={track.id!}
                      following={track.following}
                    />
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      {!!people.length && (
        <section className={resultSection}>
          {sectionTitle("people")}
          {people.map((person) => (
            <Link
              className={resultCard + " result-person gap-3 desktop:px-4"}
              key={person.handle}
              prefetch="intent"
              to={"/@" + person.handle}
            >
              <Avatar person={person} />
              <div>
                <strong>
                  <Match text={person.name} query={q} />
                </strong>{" "}
                <span className="text-muted">@{person.handle}</span>
                {person.bio && (
                  <p className="my-1 text-sm leading-copy text-body">
                    <Match text={person.bio} query={q} />
                  </p>
                )}
                <small className="hidden text-caption text-muted desktop:block">
                  {person.tracks} {person.tracks === 1 ? "track" : "tracks"}
                </small>
              </div>
            </Link>
          ))}
        </section>
      )}
      {!!kukis.length && (
        <section className={resultSection}>
          {sectionTitle("kukis")}
          {kukis.map((post) => (
            <Link
              className={
                resultCard + " result-post flex-col gap-2 desktop:px-5"
              }
              key={post.id}
              prefetch="intent"
              to={"/p/" + post.id}
            >
              <div className="flex items-center gap-1 text-xs leading-ui max-desktop:text-secondary desktop:gap-2.5 desktop:text-sm desktop:leading-ui">
                <Avatar person={post.author} size="small" />
                <strong>{post.author?.name}</strong>
                <span className="result-post-track min-w-0 truncate rounded-md text-caption text-muted desktop:order-1 desktop:ml-auto desktop:bg-soft desktop:px-2 desktop:text-xs desktop:leading-5.25 desktop:font-semibold desktop:text-body">
                  {post.track?.title}
                </span>
                <time
                  className="text-caption text-muted"
                  dateTime={post.created_at}
                >
                  {relativeDate(post.created_at)}
                </time>
              </div>
              {post.title && (
                <h3 className="text-lg leading-ui font-bold">
                  <Match text={post.title} query={q} />
                </h3>
              )}
              <p className="line-clamp-3 leading-excerpt">
                <Match text={post.excerpt} query={q} />
              </p>
              {(post.position ?? 1) > 1 && (
                <small className={resultDetail}>
                  Match in chunk {post.position}
                </small>
              )}
            </Link>
          ))}
        </section>
      )}
    </section>
  );
}
