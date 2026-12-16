import { DomUtils, parseDocument } from "htmlparser2";
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { FollowButton } from "../components/follow-button";
import { Activity, relativeDate } from "../components/posts";
import { RailSearch } from "../components/shell";
import { TabLink, Avatar, Card, TextLink } from "../components/ui";
import { metadata } from "../meta";

const filters = {
  "": "All",
  tracks: "Tracks",
  kukis: "Kukis",
  people: "People",
  topics: "Topics",
};

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    const params = new URL(request.url).searchParams;
    const q = (params.get("q") || "").trim();
    const type = (params.get("type") || "") as keyof typeof filters;
    const { kukis, ...results } = await result(
      api(request).GET("/api/v1/search", {
        params: { query: { q, type: type || undefined } },
      }),
    );

    return {
      q,
      type,
      ...results,
      kukis: kukis?.map(({ html, ...post }) => ({
        ...post,
        title: (post as { title?: string }).title,
        excerpt: DomUtils.innerText(parseDocument(html || "").children).trim(),
      })),
    };
  });

export const meta = () =>
  metadata(
    "Search · kukijar",
    "Search tracks, topics, people.",
    undefined,
    true,
  );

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

  function sectionTitle(kind: "people" | "tracks" | "kukis") {
    return (
      <div className="result-title">
        <h2>{filters[kind]}</h2>
        {!type && <TextLink to={url(kind)}>All {kind}</TextLink>}
      </div>
    );
  }

  return (
    <section className="search-page">
      <h1>{q ? `Results for “${q}”` : "Search"}</h1>
      <header>
        <div className="discovery-search">
          <RailSearch />
          <Link to="/explore">Cancel</Link>
        </div>
        <nav aria-label="Result type">
          {Object.entries(filters).map(([value, label]) => (
            <TabLink
              key={value}
              aria-current={type === value ? "page" : undefined}
              to={url(value)}
            >
              {label}
            </TabLink>
          ))}
        </nav>
        <p>Best match first · tracks ranked by effort, not popularity</p>
      </header>
      {empty && (
        <Card className="search-empty" role="status">
          <h2>
            {q
              ? `Nothing matches “${q}”`
              : "Search tracks, topics, people and kukis"}
          </h2>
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
        </Card>
      )}
      {!!topics.length && (
        <section>
          <h2>Topics</h2>
          <div className="result-topics">
            {topics.map((topic) => (
              <Link key={topic.slug} to={"/t/" + topic.slug}>
                <span aria-hidden="true">#</span>
                <div>
                  <strong>
                    <Match text={topic.name} query={q} />
                  </strong>
                  <small>{topic.learners} learning this</small>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
      {!!tracks.length && (
        <section>
          {sectionTitle("tracks")}
          <div className="result-tracks">
            {tracks.map((track) => (
              <article key={track.id}>
                <Avatar person={track.owner} />
                <div className="result-track-title">
                  <h3>
                    <Link
                      prefetch="intent"
                      to={`/@${track.owner?.handle}/${track.slug}`}
                    >
                      <Match text={track.title} query={q} />
                    </Link>
                  </h3>
                  <small>
                    <span className="desktop-only">by </span>
                    {track.owner?.name} ·{" "}
                    <span className="track-state">{track.status}</span>
                    <span className="mobile-only">
                      {" "}
                      · {track.posts} {track.posts === 1 ? "kuki" : "kukis"}
                    </span>
                  </small>
                </div>
                {!!track.topics?.length && (
                  <div className="result-tags">
                    {track.topics.map((topic) => (
                      <span key={topic} title={topic}>
                        {topic}
                      </span>
                    ))}
                  </div>
                )}
                <div className="discovery-activity text-xs leading-ui text-secondary">
                  <Activity weeks={track.activity?.weeks} />
                  <small>
                    {track.posts} {track.posts === 1 ? "kuki" : "kukis"} on this
                    track
                  </small>
                </div>
                {!track.mine && (
                  <div className="discovery-follow">
                    <FollowButton id={track.id!} following={track.following} />
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
      {!!people.length && (
        <section>
          {sectionTitle("people")}
          {people.map((person) => (
            <Link
              className="result-person"
              key={person.handle}
              prefetch="intent"
              to={"/@" + person.handle}
            >
              <Avatar person={person} />
              <div>
                <strong>
                  <Match text={person.name} query={q} />
                </strong>{" "}
                <span>@{person.handle}</span>
                {person.bio && (
                  <p>
                    <Match text={person.bio} query={q} />
                  </p>
                )}
                <small>
                  {person.tracks} {person.tracks === 1 ? "track" : "tracks"}
                </small>
              </div>
            </Link>
          ))}
        </section>
      )}
      {!!kukis.length && (
        <section>
          {sectionTitle("kukis")}
          {kukis.map((post) => (
            <Link
              className="result-post"
              key={post.id}
              prefetch="intent"
              to={"/p/" + post.id}
            >
              <div>
                <Avatar person={post.author} size="small" />
                <strong>{post.author?.name}</strong>
                <span className="result-post-track">{post.track?.title}</span>
                <time dateTime={post.created_at}>
                  {relativeDate(post.created_at)}
                </time>
              </div>
              {post.title && (
                <h3>
                  <Match text={post.title} query={q} />
                </h3>
              )}
              <p>
                <Match text={post.excerpt} query={q} />
              </p>
              {(post.position ?? 1) > 1 && (
                <small>Match in chunk {post.position}</small>
              )}
            </Link>
          ))}
        </section>
      )}
    </section>
  );
}
