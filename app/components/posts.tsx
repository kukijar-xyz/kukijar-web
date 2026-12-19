import { capture } from "../analytics";
import { authorProperties } from "../api/event-context";
import { AnimatePresence, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useMutation } from "@tanstack/react-query";
import {
  FoldVertical,
  ChevronDown,
  BookOpen,
  Bookmark,
  Check,
  Share,
  Smile,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useRevalidator } from "react-router";
import { client } from "../api/client";
import type { PostCardData } from "../api/types";
import { useViewer } from "../context";
import { PostContent } from "./post-content";
import { ReactionPicker } from "./reaction-picker";
import {
  Avatar,
  Button,
  ErrorToast,
  LinkButton,
  Row,
  Status,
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

export function PostCard({
  post,
  onTrack = false,
}: {
  post: PostCardData;
  onTrack?: boolean;
}) {
  const path = postPath(post);
  const reduced = useReducedMotion();
  const [foldHeight, setFoldHeight] = useState<number>();

  if (post.folded && foldHeight == null) {
    return (
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-card border border-line bg-card px-3 py-2.25 text-left text-caption leading-help font-normal text-secondary desktop:gap-3 desktop:px-4 desktop:py-2.5 desktop:text-sm desktop:leading-help"
        onClick={(event) => setFoldHeight(event.currentTarget.offsetHeight)}
      >
        <span className="grid size-8 flex-none place-items-center rounded-full bg-soft text-muted">
          <FoldVertical size={15} />
        </span>
        <span>
          <strong className="font-semibold text-content max-desktop:block">
            Folded by readers.
          </strong>{" "}
          <i className="not-italic max-desktop:hidden">A kuki from </i>
          <em className="not-italic desktop:underline">
            {post.author?.name}
          </em>{" "}
          · {post.track?.title} · {relativeDate(post.created_at)}
        </span>
        <span className="ml-auto flex flex-none items-center gap-1.5 text-caption leading-ui font-medium whitespace-nowrap text-body">
          Show <ChevronDown size={14} />
        </span>
      </button>
    );
  }

  return (
    <m.article
      className="post-card relative flex flex-col rounded-card border border-line bg-card"
      initial={
        foldHeight && !reduced
          ? { height: foldHeight, opacity: 0.6, overflow: "hidden" }
          : false
      }
      animate={
        foldHeight
          ? {
              height: "auto",
              opacity: 1,
              transitionEnd: { overflow: "visible" },
            }
          : undefined
      }
      transition={{ duration: reduced ? 0 : 0.26, ease: [0.2, 0.8, 0.25, 1] }}
    >
      <TextLink
        prefetch="intent"
        to={path}
        className="post-open absolute inset-0 z-0 rounded-card"
        aria-label={`Open the full kuki by ${post.author?.name || "this author"}`}
      >
        <span className="sr-only">Open kuki</span>
      </TextLink>
      <div className="post-body flex flex-col gap-2.5 px-4 pt-3.5 pb-3 desktop:gap-3 desktop:px-5 desktop:pt-4 desktop:pb-3.5">
        <div className="post-author grid flex-wrap items-center gap-x-2.5 max-desktop:grid-cols-[36px_1fr] desktop:flex desktop:gap-y-2.5">
          <Avatar person={post.author} tint />
          <div className="post-byline flex flex-wrap items-baseline gap-1 text-sm leading-ui text-muted max-desktop:col-start-2 desktop:gap-1.5">
            <TextLink
              prefetch="intent"
              to={"/@" + post.author?.handle}
              className="post-author-name font-semibold text-content no-underline hover:text-content"
            >
              {post.author?.name}
            </TextLink>
            <span className="post-handle max-desktop:hidden">
              @{post.author?.handle}
            </span>
            <span aria-hidden="true">·</span>
            <time dateTime={post.created_at} title={date(post.created_at)}>
              {relativeDate(post.created_at)}
            </time>
          </div>
          {!onTrack && (
            <TextLink
              prefetch="intent"
              to={`/@${post.author?.handle}/${post.track?.slug}`}
              className="post-track col-start-2 text-xs leading-ui font-semibold text-secondary no-underline desktop:ml-auto desktop:rounded-lg desktop:bg-soft desktop:px-2.5 desktop:py-1 desktop:text-caption desktop:text-body desktop:hover:text-body"
            >
              {post.track?.title}
            </TextLink>
          )}
        </div>
        {onTrack && post.chapter && (
          <div className="post-chapter">
            <BookOpen size={13} />
            Chapter {post.chapter.n} · {post.chapter.title}
          </div>
        )}
        {post.title && (
          <h2 className="text-subtitle leading-summary font-bold tracking-book text-content desktop:text-lg desktop:leading-summary">
            <TextLink className="no-underline" prefetch="intent" to={path}>
              {post.title}
            </TextLink>
          </h2>
        )}
        <PostContent html={post.html} />
      </div>
      {!onTrack && <ReactBar post={post} />}
    </m.article>
  );
}

const longTime = new Intl.RelativeTimeFormat("en");

export function relativeDate(
  value?: string,
  style: "short" | "long" = "short",
) {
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
    if (style === "long") {
      return longTime.format(-minutes, "minute");
    }

    return `${minutes}m`;
  }

  if (minutes < 1440) {
    const count = Math.floor(minutes / 60);
    if (style === "long") {
      return longTime.format(-count, "hour");
    }

    return `${count}h`;
  }

  if (minutes < 10080) {
    const count = Math.floor(minutes / 1440);
    if (style === "long") {
      return longTime.format(-count, "day");
    }

    return `${count}d`;
  }

  return date(value);
}

export function date(value?: string) {
  if (value) {
    return new Date(value).toLocaleDateString("en", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  }

  return "";
}

export function ReactBar({
  post,
  children,
}: {
  children?: ReactNode;
  post: Pick<
    PostCardData,
    "author" | "id" | "saved" | "own" | "reactions" | "share_url"
  >;
}) {
  const me = useViewer();
  const revalidator = useRevalidator();
  const params = { path: { id: post.id! } };
  const bookmark = useMutation({
    mutationFn: async (save: boolean) => {
      if (save) {
        return client.PUT("/api/v1/posts/{id}/save", {
          params,
        });
      }

      return client.DELETE("/api/v1/posts/{id}/save", { params });
    },
    onSuccess: async (_, save) => {
      if (save) {
        capture("kuki_saved", {
          kuki_id: post.id,
          ...authorProperties(post.author),
        });
      }
      await revalidator.revalidate();
    },
  });
  const saved = bookmark.isPending ? bookmark.variables : !!post.saved;
  const [copied, setCopied] = useState(false);
  const [manualLink, setManualLink] = useState("");
  const [shareError, setShareError] = useState("");
  useEffect(() => {
    if (!copied) {
      return;
    }

    const timeout = setTimeout(() => setCopied(false), 1600);

    return () => clearTimeout(timeout);
  }, [copied]);

  async function share() {
    const url = new URL(postPath(post), location.origin).href;
    setManualLink("");
    setShareError("");
    if (navigator.share) {
      try {
        await navigator.share({ url });

        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setShareError("Couldn’t share the link");
        setManualLink(url);

        return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setShareError("Couldn’t copy the link");
      setManualLink(url);
    }
  }

  function renderReactions() {
    if (me) {
      return (
        <ReactionPicker
          author={post.author}
          key={post.id}
          id={post.id!}
          mine={post.reactions?.mine}
        />
      );
    }

    return (
      <LinkButton to="/login" variant="ghost" className="guest-react">
        <Smile size={16} />
        React
      </LinkButton>
    );
  }

  function renderSaveButton() {
    if (me) {
      return (
        <Button
          variant="ghost"
          className="bookmark-toggle"
          aria-label={saved ? "Saved kuki, remove from saved" : "Save kuki"}
          aria-pressed={saved}
          aria-busy={bookmark.isPending}
          disabled={bookmark.isPending}
          onClick={() => bookmark.mutate(!saved)}
        >
          <AnimatePresence initial={false}>
            <m.span
              key={String(saved)}
              className="inline-flex"
              initial={{ scale: 0.72, rotate: -16, y: 2 }}
              animate={{ scale: 1, rotate: 0, y: 0 }}
              transition={{ type: "spring", stiffness: 620, damping: 19 }}
            >
              <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
            </m.span>
          </AnimatePresence>
          {saved ? "Saved" : "Save"}
        </Button>
      );
    }

    return (
      <LinkButton
        to="/login"
        variant="ghost"
        className="bookmark-toggle"
        aria-label="Save kuki"
      >
        <Bookmark size={17} />
        Save
      </LinkButton>
    );
  }

  function renderShareIcon() {
    if (copied) {
      return (
        <m.span
          className="inline-flex"
          initial={{ scale: 0.6, rotate: -18 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 540, damping: 20 }}
        >
          <Check size={17} />
        </m.span>
      );
    }

    return <Share size={17} />;
  }

  return (
    <div className="post-actions relative z-1 rounded-b-card border-t border-line-soft bg-card px-2.5 py-2 desktop:px-4 desktop:py-2.5">
      <div className="post-actions-row flex flex-wrap items-center gap-1 desktop:gap-2">
        {!post.own && renderReactions()}
        <div className="reaction-summary flex items-center gap-2 text-caption leading-ui text-secondary max-desktop:ml-px">
          <span className="reaction-top flex items-center">
            {post.reactions?.top?.map((reaction) => (
              <span
                className="flex size-8 items-center justify-center rounded-full border border-line bg-card text-lg leading-ui not-first:-ml-2"
                key={reaction.id}
              >
                {reaction.emoji}
              </span>
            ))}
          </span>
          <span>{post.reactions?.summary}</span>
        </div>
        {children}
        <span className="post-actions-spacer flex-1" />
        {renderSaveButton()}
        <Button
          variant="ghost"
          className="share-post"
          aria-label={copied ? "Link copied" : "Share"}
          onClick={share}
        >
          {renderShareIcon()}
          Share
        </Button>
      </div>
      {manualLink && (
        <input
          aria-label="Copy post link"
          readOnly
          autoFocus
          value={manualLink}
          onFocus={(event) => event.currentTarget.select()}
          onBlur={() => setManualLink("")}
        />
      )}
      {shareError && (
        <ErrorToast title={shareError} onDismiss={() => setShareError("")} />
      )}
      <Status
        error={bookmark.isError}
        errorTitle={
          bookmark.variables
            ? "Couldn’t save this kuki"
            : "Couldn’t remove this kuki from Saved"
        }
      >
        {bookmark.error?.message ||
          (bookmark.isPaused
            ? "You’re offline. Waiting for a connection…"
            : null)}
      </Status>
    </div>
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
      {weeks.map((active, index) => (
        <span
          key={index}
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
  const query = new URLSearchParams(search);
  query.set("cursor", next || "");
  if (next) {
    return <LinkButton to={pathname + "?" + query}>Older</LinkButton>;
  }

  return null;
}
