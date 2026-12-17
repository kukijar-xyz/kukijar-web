import { createHash } from "node:crypto";
import { capture } from "../analytics";
import { authorProperties } from "../api/event-context";
import { useEffect } from "react";
import { DomUtils, parseDocument } from "htmlparser2";
import { Reactors } from "../components/reactors";
import { FoldedPost } from "../components/folded-post";
import {
  ChevronLeft,
  ChevronRight,
  Route,
  Ellipsis,
  Pencil,
  Trash2,
  Check,
} from "lucide-react";
import {
  redirect,
  Link,
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { client } from "../api/client";
import { ApiButton } from "../components/api-form";
import { useViewer } from "./app";
import { PostContent } from "../components/post-content";
import { ReactBar, date, postPath, relativeDate } from "../components/posts";
import {
  Avatar,
  Button,
  Menu,
  MenuItem,
  LinkButton,
  Stack,
} from "../components/ui";
import { metadata } from "../meta";

export const loader = ({ request, params, url }: LoaderFunctionArgs) =>
  page(async () => {
    const post = await result(
      api(request).GET("/api/v1/posts/{id}", {
        params: { path: { id: params.id! } },
      }),
    );
    const path = postPath(post);
    if (
      post.share_url &&
      path !== url.pathname &&
      /^\/p\/[a-zA-Z0-9_-]+$/.test(path)
    ) {
      throw redirect(path + url.search, 301);
    }

    const excerpt = DomUtils.innerText(
      parseDocument(post.chunks?.[0]?.html || "").children,
    )
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, 260);

    const origin = appOrigin(request);
    const version = createHash("sha256")
      .update(
        JSON.stringify([
          post.updated_at,
          post.title,
          excerpt,
          post.author?.handle,
          post.author?.color,
          post.track?.title,
          post.number,
        ]),
      )
      .digest("hex")
      .slice(0, 16);

    return {
      post,
      excerpt,
      version,
      url: origin + path,
    };
  });

export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) => {
  if (!data) {
    return metadata("Kuki · kukijar");
  }

  const { post, excerpt, url } = data;
  const origin = new URL(url).origin;
  const title = post.title || excerpt.slice(0, 70) || "Kuki";
  const author = post.author?.name;
  let image;
  if (post.id) {
    image = origin + "/og/p/" + post.id + ".png?v=" + data.version;
  }

  let rss;
  if (post.author?.handle && post.track?.slug) {
    rss =
      origin + "/@" + post.author.handle + "/" + post.track.slug + "/rss.xml";
  }

  return metadata(
    [title, author, "kukijar"].filter(Boolean).join(" · "),
    excerpt.slice(0, 200),
    url,
    {
      type: "article",
      image,
      rss,
      noindex: post.indexable === false || post.folded,
    },
  );
};

export default function Post() {
  const { post: p } = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const me = useViewer();

  // A loader also runs on hover and revalidation. Count only a mounted post.
  useEffect(() => {
    if (p.id) {
      let author = p.author;
      if (p.own && me) {
        author = me;
      }
      capture("kuki_opened", {
        kuki_id: p.id,
        track_id: p.track?.id,
        ...authorProperties(author),
      });
    }
  }, [p.id]);

  if (p.own && p.folded) {
    return <FoldedPost post={p} />;
  }

  const track = "/@" + p.author?.handle + "/" + p.track?.slug;
  const age = relativeDate(p.created_at);
  const followParams = { path: { id: p.track?.id || "" } };

  function renderPostActions() {
    if (p.own) {
      return (
        <Menu
          align="end"
          className="kuki-menu"
          trigger={
            <Button variant="ghost" aria-label="More kuki options">
              <Ellipsis size={22} />
            </Button>
          }
        >
          <MenuItem onSelect={() => void navigate("/p/" + p.id + "/edit")}>
            <Pencil size={16} /> Edit kuki
          </MenuItem>
          <MenuItem onSelect={() => void navigate("/p/" + p.id + "/delete")}>
            <Trash2 size={16} /> Delete kuki
          </MenuItem>
          <MenuItem>Cancel</MenuItem>
        </Menu>
      );
    }

    function renderReaderActions() {
      if (!me) {
        return (
          <LinkButton to={"/login?next=" + encodeURIComponent("/p/" + p.id)}>
            Follow
          </LinkButton>
        );
      }

      if (p.following) {
        return (
          <ApiButton
            aria-label="Following, unfollow track"
            aria-pressed
            variant="secondary"
            pending="Unfollowing…"
            onSuccess={() =>
              capture("follow_changed", {
                ...authorProperties(p.author),
                track_id: p.track?.id,
                following: false,
              })
            }
            action={() =>
              client.DELETE("/api/v1/tracks/{id}/follow", {
                params: followParams,
              })
            }
          >
            <Check size={14} /> Following
          </ApiButton>
        );
      }

      return (
        <ApiButton
          variant="primary"
          pending="Following…"
          onSuccess={() =>
            capture("follow_created", {
              ...authorProperties(p.author),
              track_id: p.track?.id,
              mode: "selected",
            })
          }
          action={() =>
            client.PUT("/api/v1/tracks/{id}/follow", {
              params: followParams,
            })
          }
        >
          Follow
        </ApiButton>
      );
    }

    return (
      p.track?.id && (
        <div className="reader-follow">{renderReaderActions()}</div>
      )
    );
  }

  function renderNextPost() {
    if (p.next) {
      return (
        <Link prefetch="intent" to={"/p/" + p.next.id}>
          <span>Next in track →</span>
          {p.next.excerpt}
        </Link>
      );
    }

    return (
      <div className="no-next text-right">
        <span>Next in track →</span>
        {p.following || p.own
          ? "Nothing yet"
          : "Nothing yet · follow to get it"}
      </div>
    );
  }

  return (
    <Stack className="reader">
      <Link
        to="/"
        className="reader-back text-sm leading-ui font-medium text-secondary"
      >
        ← Back to feed
      </Link>
      <article className="overflow-hidden bg-card desktop:rounded-sheet desktop:border desktop:border-line">
        <header className="flex flex-col gap-3 border-b border-line-soft px-2 pt-2.5 pb-4.5 leading-ui desktop:gap-3.5 desktop:px-7 desktop:py-5.5">
          <div className="reader-track flex items-center gap-1 desktop:gap-3">
            <Link to="/" aria-label="Back to feed">
              <ChevronLeft size={22} />
            </Link>
            <Link
              className="mr-auto text-sm leading-ui font-semibold text-body max-desktop:truncate desktop:text-label"
              prefetch="intent"
              to={track}
            >
              {p.track?.title}
            </Link>
            {p.number != null && (
              <span className="text-xs leading-ui font-medium text-muted">
                kuki {p.number} on this track
              </span>
            )}
            {renderPostActions()}
          </div>
          {p.step_title && (
            <Link
              className="reader-step flex items-center gap-1.25 text-caption leading-welcome font-medium wrap-anywhere text-body max-desktop:px-3 max-desktop:pt-1.75 max-desktop:pb-0.5 desktop:-mt-1.25 desktop:mb-1.25"
              prefetch="intent"
              to={track + "/roadmap" + (p.step_id ? "#" + p.step_id : "")}
            >
              <Route size={14} aria-hidden />
              <strong>Roadmap</strong>
              <ChevronRight size={12} aria-hidden />
              <span>{p.step_title}</span>
            </Link>
          )}
          {p.title && (
            <h1 className="text-2xl leading-tight font-bold tracking-heading max-desktop:px-3 desktop:mt-0.5 desktop:text-title">
              {p.title}
            </h1>
          )}
          <div className="reader-author flex items-center gap-2.5 max-desktop:px-3 max-desktop:text-label desktop:gap-3">
            <Avatar person={p.author} />
            <div>
              <Link
                className="font-semibold"
                prefetch="intent"
                to={"/@" + p.author?.handle}
              >
                {p.author?.name}
              </Link>
              <div className="text-xs leading-ui text-secondary desktop:text-caption">
                @{p.author?.handle}{" "}
                {age && (
                  <>
                    ·{" "}
                    <time title={date(p.created_at)} dateTime={p.created_at}>
                      <span className="max-desktop:hidden">
                        {relativeDate(p.created_at, "long")}
                      </span>
                      <span className="desktop:hidden">{age}</span>
                    </time>
                  </>
                )}{" "}
                {p.read_minutes != null && <>· {p.read_minutes} min read</>}
              </div>
            </div>
          </div>
        </header>
        <div className="reader-chunks px-4 py-1 desktop:px-7 desktop:py-2">
          {p.chunks?.map((ch) => (
            <section
              className="flex gap-3 py-4 not-first:border-t not-first:border-line-soft before:w-0.75 before:rounded-xs before:bg-band desktop:gap-4.5 desktop:py-5"
              key={ch.position}
            >
              <PostContent html={ch.html} />
            </section>
          ))}
        </div>
        <ReactBar post={p}>
          {p.own && p.reactors && <Reactors post={p} />}
        </ReactBar>
      </article>
      {(p.prev || p.next) && (
        <nav
          className="flex flex-wrap gap-3 max-desktop:px-4"
          aria-label="More in this track"
        >
          {p.prev && (
            <Link prefetch="intent" to={"/p/" + p.prev.id}>
              <span>← Previous in track</span>
              {p.prev.excerpt}
            </Link>
          )}
          {renderNextPost()}
        </nav>
      )}
    </Stack>
  );
}
