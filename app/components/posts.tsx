import { Bookmark, Share, Smile } from "lucide-react";
import { useState } from "react";
import { useLocation } from "react-router";
import { client } from "../api/client";
import type { PostCardData, Schema } from "../api/types";
import { useViewer } from "../routes/app";
import { ApiButton, ApiForm } from "./api-form";
import { FollowButton } from "./follow-button";
import { PostContent } from "./post-content";
import {
  Avatar,
  Button,
  Card,
  Chip,
  Dialog,
  Heading,
  LinkButton,
  Row,
  Select,
  Stack,
  Status,
  Text,
  Textarea,
  TextLink,
} from "./ui";
export function postPath(post: { id?: string; share_url?: string }) {
  try {
    const path = new URL(post.share_url || "", "https://kukijar.invalid")
      .pathname;
    if (path.startsWith("/p/")) {
      return path;
    }
  } catch {
    /* Use the immutable id if a share URL is absent. */
  }
  return "/p/" + encodeURIComponent(post.id || "");
}
export function PostCard({ post }: { post: PostCardData }) {
  const path = postPath(post);
  return (
    <article className="post-card">
      <TextLink
        to={path}
        className="post-open"
        aria-label={`Open the full kuki by ${post.author?.name || "this author"}`}
      >
        <span className="sr-only">Open kuki</span>
      </TextLink>
      <div className="post-body">
        <div className="post-author">
          <Avatar person={post.author} tint />
          <div className="post-byline">
            <TextLink
              to={"/@" + post.author?.handle}
              className="post-author-name"
            >
              {post.author?.name}
            </TextLink>
            <span className="post-handle">@{post.author?.handle}</span>
            <span aria-hidden="true">·</span>
            <time dateTime={post.created_at} title={date(post.created_at)}>
              {relativeDate(post.created_at)}
            </time>
          </div>
          <TextLink
            to={`/@${post.author?.handle}/${post.track?.slug}`}
            className="post-track"
          >
            {post.track?.title}
          </TextLink>
        </div>
        {post.title && (
          <h2>
            <TextLink to={path}>{post.title}</TextLink>
          </h2>
        )}
        {post.folded ? (
          <details>
            <summary>Readers folded this kuki. Open to read.</summary>
            <PostContent html={post.html} />
          </details>
        ) : (
          <PostContent html={post.html} />
        )}
      </div>
      <ReactBar post={post} />
    </article>
  );
}
function relativeDate(value?: string) {
  if (!value) {
    return "";
  }
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(value)) / 60000),
  );
  if (minutes < 1) {
    return "now";
  }
  if (minutes < 60) {
    return `${minutes}m`;
  }
  if (minutes < 1440) {
    return `${Math.floor(minutes / 60)}h`;
  }
  if (minutes < 10080) {
    return `${Math.floor(minutes / 1440)}d`;
  }
  return date(value);
}
export function date(value?: string) {
  return value
    ? new Date(value).toLocaleDateString("en", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      })
    : "";
}
export function ReactBar({
  post,
}: {
  post: Pick<PostCardData, "id" | "saved" | "own" | "reactions" | "share_url">;
}) {
  const me = useViewer();
  const [notice, setNotice] = useState("");
  const kinds = [
    ["sweet", "🍪 Sweet"],
    ["insight", "💡 Insightful"],
    ["dope", "🔥 Dope"],
    ["curious", "👀 Interesting"],
    ["learned", "🧠 Learned this"],
    ["slop", "🗑️ Slop"],
  ];
  const saved = post.saved;
  return (
    <div className="post-actions">
      <div className="post-actions-row">
        {!post.own &&
          (me ? (
            <Dialog
              sheet
              title="React to this kuki"
              trigger={
                <Button variant="ghost">
                  <Smile size={16} />
                  {post.reactions?.mine || "React"}
                </Button>
              }
            >
              <ApiForm
                submit={(form) =>
                  client.PUT("/api/v1/posts/{id}/reaction", {
                    params: { path: { id: post.id! } },
                    body: {
                      kind: String(form.get("kind")) as
                        | "sweet"
                        | "insight"
                        | "dope"
                        | "curious"
                        | "learned"
                        | "slop",
                      reason: String(form.get("reason") || ""),
                    },
                  })
                }
                success="Reaction saved"
              >
                <Stack>
                  <Select
                    name="kind"
                    aria-label="Reaction"
                    defaultValue={post.reactions?.mine || "sweet"}
                  >
                    {kinds.map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </Select>
                  <Textarea
                    name="reason"
                    aria-label="Reason for slop"
                    placeholder="If marking as slop, explain why. Only the author and moderators see this."
                  />
                  <Button type="submit" variant="primary">
                    Save reaction
                  </Button>
                </Stack>
              </ApiForm>
              {post.reactions?.mine && (
                <ApiButton
                  action={() =>
                    client.DELETE("/api/v1/posts/{id}/reaction", {
                      params: { path: { id: post.id! } },
                    })
                  }
                  pending="Removing…"
                  success="Reaction removed"
                >
                  Remove reaction
                </ApiButton>
              )}
            </Dialog>
          ) : (
            <LinkButton to="/login" variant="ghost">
              <Smile size={16} />
              React
            </LinkButton>
          ))}
        <div className="reaction-summary">
          <span className="reaction-top">
            {post.reactions?.top?.map((reaction) => (
              <span key={reaction.id}>{reaction.emoji}</span>
            ))}
          </span>
          <span>{post.reactions?.summary}</span>
        </div>
        <span className="post-actions-spacer" />
        {me ? (
          saved ? (
            <ApiButton
              variant="ghost"
              aria-label="Unsave kuki"
              action={() =>
                client.DELETE("/api/v1/posts/{id}/save", {
                  params: { path: { id: post.id! } },
                })
              }
              pending="Unsaving…"
              success="Removed from saved"
            >
              <Bookmark size={17} fill="currentColor" />
              Saved
            </ApiButton>
          ) : (
            <ApiButton
              variant="ghost"
              aria-label="Save kuki"
              action={() =>
                client.PUT("/api/v1/posts/{id}/save", {
                  params: { path: { id: post.id! } },
                })
              }
              pending="Saving…"
              success="Kuki saved"
            >
              <Bookmark size={17} />
              Save
            </ApiButton>
          )
        ) : (
          <LinkButton to="/login" variant="ghost">
            <Bookmark size={17} />
            Save
          </LinkButton>
        )}
        <Button
          variant="ghost"
          onClick={async () => {
            try {
              const url = new URL(postPath(post), location.origin).href;
              if (navigator.share) {
                await navigator.share({ url });
              } else {
                await navigator.clipboard.writeText(url);
                setNotice("Link copied");
              }
            } catch {
              setNotice("Sharing wasn't completed.");
            }
          }}
        >
          <Share size={17} />
          Share
        </Button>
      </div>
      <Status>{notice}</Status>
    </div>
  );
}
export function TrackCard({ track }: { track: Schema<"ExploreTrack"> }) {
  return (
    <Card>
      <Stack>
        <Row className="flex-nowrap items-start">
          <Avatar person={track.owner} />
          <Stack className="min-w-0 flex-1 gap-0">
            <Heading level={2}>
              <TextLink
                to={`/@${track.owner?.handle}/${track.slug}`}
                className="no-underline"
              >
                {track.title}
              </TextLink>
            </Heading>
            <Text muted>
              by{" "}
              <TextLink to={"/@" + track.owner?.handle}>
                {track.owner?.name}
              </TextLink>
            </Text>
          </Stack>
          <FollowButton id={track.id!} following={track.following} />
        </Row>
        {track.latest_html && <PostContent html={track.latest_html} />}
        <Row>
          {track.topic && <Chip>{track.topic.name}</Chip>}
          <Activity weeks={track.activity?.weeks} />
        </Row>
      </Stack>
    </Card>
  );
}
export function Activity({ weeks = [] }: { weeks?: boolean[] }) {
  return (
    <Row
      className="gap-1"
      role="img"
      aria-label={
        "Posted in " + weeks.filter(Boolean).length + " of the last 12 weeks"
      }
    >
      {weeks.map((active, i) => (
        <span
          key={i}
          className={
            active
              ? "size-2 rounded-xs bg-success"
              : "size-2 rounded-xs bg-soft"
          }
        />
      ))}
    </Row>
  );
}
export function Pagination({ next }: { next?: string }) {
  const { pathname, search } = useLocation();
  const q = new URLSearchParams(search);
  q.set("cursor", next || "");
  return next ? <LinkButton to={pathname + "?" + q}>Older</LinkButton> : null;
}
