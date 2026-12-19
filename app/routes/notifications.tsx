import { capture } from "../analytics";
import { authorProperties } from "../api/event-context";
import { useMutation } from "@tanstack/react-query";
import { Fragment, useEffect, useId, useState } from "react";
import {
  SlidersHorizontal,
  Bell,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  LoaderCircle,
  Trash2,
} from "lucide-react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import type { Schema } from "../api/types";
import { ApiButton } from "../components/api-form";
import { DomUtils, parseDocument } from "htmlparser2";
import { relativeDate } from "../components/posts";
import {
  EmptyState,
  Avatar,
  Button,
  Dialog,
  Switch,
  ErrorToast,
  Row,
  TextLink,
} from "../components/ui";
import { metadata } from "../meta";

// Shared by the loader and "Show older", which loads later pages in the browser.
function withExcerpts(items: Schema<"Notification">[] = []) {
  return items.map(({ post_html, ...item }) => ({
    ...item,
    excerpt: post_html
      ? DomUtils.innerText(parseDocument(post_html).children).trim()
      : undefined,
  }));
}

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);

    const data = await result(api(request).GET("/api/v1/notifications"));

    return { ...data, items: withExcerpts(data.items) };
  });

type Notice = Schema<"Notification"> & {
  excerpt?: string;
};

export const meta = () =>
  metadata(
    "Notifications · kukijar",
    "Reactions, follows and invites. Grouped, never counted.",
  );

const noticeRow =
  "relative flex gap-3 not-first:border-t not-first:border-line-soft px-4.5 py-3.5 max-desktop:data-[new=false]:px-3.5 desktop:gap-3.5 desktop:px-5 desktop:py-4";
const actorsStyle =
  "notice-actors relative grid size-9 flex-none place-items-center rounded-full has-[svg]:bg-soft has-[svg]:text-secondary desktop:size-10";
const noticeCopy =
  "notice-copy flex min-w-0 flex-1 flex-col gap-1.5 text-sm leading-copy wrap-anywhere desktop:gap-2 desktop:text-label desktop:leading-normal";
const excerptStyle =
  "truncate rounded-input border border-line-soft bg-subtle px-3 py-2 text-sm leading-copy text-body";
const olderButton =
  "h-13 w-full rounded-none border-t border-line-soft text-ink";
// Module scope keeps the ref stable, so a re-render does not focus the row again.
const focusOnMount = (el: HTMLElement | null) => el?.focus();
const footerNote =
  "text-center text-xs leading-ui text-muted desktop:text-caption";

function sentence(n: Notice) {
  const actors = (
    <>
      {n.actors?.map((actor, index) => (
        <Fragment key={actor.handle}>
          {index > 0 && ", "}
          <strong>{actor.name}</strong>
        </Fragment>
      ))}
      {n.has_more && " and others"}
    </>
  );
  const title = n.post_title && <strong>“{n.post_title}”</strong>;
  switch (n.kind) {
    case "reaction":
      if (!n.post_title) {
        return <>{actors} reacted to your kuki</>;
      }

      return (
        <>
          {actors} reacted to{" "}
          <span className="max-desktop:hidden">your kuki</span>
          <strong className="desktop:hidden">{n.post_title}</strong>
        </>
      );
    case "follow":
      return (
        <>
          {actors} started following <strong>{n.track?.title}</strong>
        </>
      );
    case "new_track":
      return (
        <>
          {actors} started{" "}
          <span className="max-desktop:hidden">a new track: </span>
          <strong>{n.track?.title}</strong>
          {n.prompt === "open" && (
            <>
              <span className="max-desktop:hidden">
                . You follow only some of their tracks, so it isn’t in your feed
                yet.
              </span>
              <span className="desktop:hidden">. Add it to your feed?</span>
            </>
          )}
        </>
      );
    case "invite_accepted":
      return <>{actors} accepted your invite and joined kukijar</>;
    case "slop":
      if (!title) {
        return "A reader marked your kuki as slop";
      }

      return (
        <>
          A reader marked <span className="max-desktop:hidden">your kuki </span>
          {title} as slop
        </>
      );
    case "folded":
      return <>Readers folded {title || "your kuki"}</>;
    case "probation_ended":
      return (
        <>
          <strong>Your probation is over.</strong> Your kukis now show on
          Explore
          <span className="max-desktop:hidden">
            {" "}
            and topic pages, and you have invites to give
          </span>
          .
        </>
      );
    case "posting_open":
      return "You can post on kukijar";
    case "club_request":
      return (
        <>
          {actors} asked to join {n.read?.title}
        </>
      );
    case "club_approved":
      return "You joined " + n.read?.title;
    case "club_removed":
      return "You left " + n.read?.title;
    case "chapter_open":
      return "A new chapter is open in " + n.read?.title;
    default:
      return "Your account has an update";
  }
}

const preferences = [
  [
    "reactions",
    "Reactions to my kukis",
    "One line per kuki, grouped. No numbers.",
  ],
  [
    "follows",
    "New followers",
    "When someone follows one of your tracks or all of them.",
  ],
  [
    "new_tracks",
    "New tracks from people I follow",
    "Only for people whose tracks you picked one by one.",
  ],
] as const;

const preferenceRow =
  "flex min-h-14.25 items-center gap-3 border-t border-line-soft text-label font-medium desktop:min-h-0 desktop:items-start desktop:py-2.5 desktop:text-sm desktop:leading-ui desktop:font-semibold desktop:last-of-type:pb-0";
const preferenceHelp =
  "mt-0.5 hidden text-caption leading-help font-normal text-secondary desktop:block";

function Preference({
  label,
  help,
  ...props
}: {
  label: string;
  help: string;
  checked: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const id = useId();

  return (
    <div className={preferenceRow}>
      <div className="flex-1">
        <label htmlFor={id}>{label}</label>
        <small className={preferenceHelp} id={id + "-help"}>
          {help}
        </small>
      </div>
      <Switch id={id} aria-describedby={id + "-help"} {...props} />
    </div>
  );
}

export default function Notifications() {
  const n = useLoaderData<typeof loader>();
  const [open, setOpen] = useState(false);
  const graduation = n.items?.find(
    (item) => item.new && item.kind === "probation_ended",
  );
  useEffect(() => {
    if (!graduation) {
      return;
    }
    let timestamp;
    if (graduation.at && Number.isFinite(Date.parse(graduation.at))) {
      timestamp = new Date(graduation.at);
    }
    capture("probation_ended", { $set: { probation: false } }, timestamp);
  }, [graduation?.id, graduation?.at, !!graduation]);

  const [older, setOlder] = useState<{
    items: Notice[];
    next?: string;
    first?: string;
  }>({ items: [], next: n.next });
  const loadOlder = useMutation({
    mutationFn: async (cursor: string) => {
      const { data } = await client.GET("/api/v1/notifications", {
        params: { query: { cursor } },
      });

      return data!;
    },
    onSuccess: (data) => {
      const items = withExcerpts(data.items);
      setOlder((prev) => ({
        items: [...prev.items, ...items],
        next: data.next,
        first: items[0]?.id,
      }));
    },
  });
  const all = [...(n.items ?? []), ...older.items];

  let showOlder = null;
  if (loadOlder.isError) {
    showOlder = (
      <div className="flex min-h-13 items-center justify-between gap-2 border-t border-line-soft py-1 pr-2 pl-5">
        <span role="alert" className="flex items-center gap-2 text-sm">
          <CircleAlert className="flex-none text-danger" size={18} />
          Couldn’t load older notifications
        </span>
        <Button
          variant="ghost"
          className="text-ink underline underline-offset-3"
          autoFocus
          onClick={() => loadOlder.mutate(older.next!)}
        >
          Try again
        </Button>
      </div>
    );
  } else if (loadOlder.isPending) {
    showOlder = (
      <Button
        variant="ghost"
        className={olderButton + " text-secondary hover:bg-transparent"}
        aria-disabled="true"
      >
        <LoaderCircle className="motion-safe:animate-spin" size={16} />
        Loading older…
      </Button>
    );
  } else if (older.next) {
    showOlder = (
      <Button
        variant="ghost"
        className={olderButton}
        onClick={() => loadOlder.mutate(older.next!)}
      >
        Show older
        <ChevronDown size={16} />
      </Button>
    );
  }

  const [saved, setSaved] = useState(n.settings);
  const save = useMutation({
    mutationFn: async (body: Schema<"NotificationSettings">) => {
      const { data } = await client.PUT("/api/v1/notifications/settings", {
        body,
      });

      return data;
    },
    onSuccess: setSaved,
  });

  const settings = (
    <div
      className="notice-settings flex flex-col gap-1 leading-ui desktop:overflow-hidden desktop:rounded-card desktop:border desktop:border-line desktop:bg-card desktop:p-4.5"
      aria-busy={save.isPending}
    >
      <h2 className="mb-1.5 text-section font-bold desktop:mb-2 desktop:text-caption desktop:font-semibold desktop:tracking-eyebrow desktop:text-muted desktop:uppercase">
        Notify me about
      </h2>
      {preferences.map(([name, label, help]) => (
        <Preference
          key={name}
          label={label}
          help={help}
          checked={!!(save.isPending ? save.variables : saved)?.[name]}
          disabled={save.isPending || !saved}
          onCheckedChange={(checked) =>
            save.mutate({ ...saved, [name]: checked })
          }
        />
      ))}
      <div className={preferenceRow}>
        <div className="flex-1">
          Invites, access and moderation
          <small className={preferenceHelp}>
            Slop reasons, folded kukis, probation and invites.
          </small>
        </div>
        <strong className="text-caption font-semibold text-secondary desktop:mt-0.5">
          Always on
        </strong>
      </div>
    </div>
  );

  return (
    <div className="notifications-page grid grid-cols-1 gap-4.5 leading-ui desktop:gap-5">
      {save.error && (
        <ErrorToast
          key={save.submittedAt}
          title="Couldn’t save notification settings"
        >
          {save.error.message}
        </ErrorToast>
      )}
      {!saved && <ErrorToast title="Notification settings are unavailable." />}
      <header className="max-desktop:-mx-3 max-desktop:-mt-3 max-desktop:flex max-desktop:h-16.25 max-desktop:items-center max-desktop:justify-between max-desktop:border-b max-desktop:border-line max-desktop:bg-subtle max-desktop:pr-2 max-desktop:pl-4">
        <h1 className="text-xl leading-ui font-bold tracking-heading text-ink desktop:text-title desktop:text-content">
          Notifications
        </h1>
        <p className="mt-1 hidden text-label text-secondary desktop:block">
          Reactions, follows and invites. Grouped, never counted.
        </p>
        <Dialog
          sheet
          open={open}
          onOpenChange={setOpen}
          title="Notification settings"
          trigger={
            <Button
              variant="ghost"
              size="icon"
              className="flex desktop:hidden"
              aria-label="Notification settings"
            >
              <SlidersHorizontal size={18} />
            </Button>
          }
        >
          {settings}
          <p className="mt-2.5 mb-4 text-caption leading-copy text-secondary">
            No emails or push for now. New kukis are in your feed, not here.
          </p>
          <Button
            variant="primary"
            className="h-12 w-full rounded-xl text-label leading-ui"
            disabled={save.isPending}
            onClick={() => setOpen(false)}
          >
            Done
          </Button>
        </Dialog>
      </header>
      {[true, false].map((isNew) => {
        const items = all.filter((item) => !!item.new === isNew);
        if (!items.length) {
          return null;
        }

        function renderGroupTitle() {
          if (isNew) {
            return (
              <>
                New
                <span className="max-desktop:hidden">
                  {" since your last visit"}
                </span>
              </>
            );
          }

          return "Earlier";
        }

        return (
          <section key={String(isNew)}>
            <h2 className="mb-2.5 pl-1 text-xs leading-ui font-semibold tracking-eyebrow text-muted uppercase desktop:pl-0 desktop:text-caption">
              {renderGroupTitle()}
            </h2>
            <div className="overflow-hidden rounded-card border border-line bg-card">
              <ul>
                {items.map((x) => {
                  // Moves focus to the first loaded row, so "Show older" can unmount.
                  const focus = x.id === older.first;
                  if (x.kind === "trust_level" && x.trust) {
                    return <TrustNotice key={x.id} item={x} focus={focus} />;
                  }

                  const timestamp = (
                    <time
                      className="text-caption text-muted desktop:absolute desktop:top-4 desktop:right-5 desktop:leading-ui"
                      dateTime={x.at}
                    >
                      {relativeDate(x.at)}
                    </time>
                  );

                  let path;
                  if (x.read) {
                    path =
                      "/reads/" +
                      x.read.slug +
                      (x.chapter ? "/" + x.chapter : "") +
                      (x.kind === "club_request" ? "?host=requests" : "");
                  } else if (x.post_id) {
                    path = "/p/" + x.post_id;
                  } else if (x.track?.handle) {
                    path = `/@${x.track.handle}/${x.track.slug}`;
                  } else {
                    path = "/rules";
                  }

                  function renderActors() {
                    if (x.actors?.length) {
                      return x.actors
                        .slice(0, 2)
                        .map((actor) => (
                          <Avatar
                            key={actor.handle}
                            person={actor}
                            tint
                            size="small"
                          />
                        ));
                    }

                    if (x.kind === "slop") {
                      return <Trash2 size={18} />;
                    }

                    if (x.kind === "probation_ended") {
                      return <CheckCircle2 size={18} />;
                    }

                    return <Bell size={18} />;
                  }

                  function renderDetails() {
                    if (x.kind === "follow" && x.actors?.[0]?.tracks?.length) {
                      return (
                        <small className="max-desktop:hidden">
                          {x.actors[0].tracks.join(" · ")}
                        </small>
                      );
                    }

                    return null;
                  }

                  return (
                    <li
                      className={noticeRow}
                      key={x.id}
                      data-new={isNew}
                      tabIndex={focus ? -1 : undefined}
                      ref={focus ? focusOnMount : undefined}
                    >
                      <div className={actorsStyle} aria-hidden="true">
                        {renderActors()}
                      </div>
                      <div className={noticeCopy + " desktop:pr-11"}>
                        <div>
                          <TextLink to={path}>{sentence(x)}</TextLink>
                          {x.kind !== "reaction" &&
                            x.kind !== "follow" &&
                            timestamp}
                        </div>
                        {renderDetails()}
                        {x.kind === "folded" && (
                          <small>
                            It stays on your track, collapsed in feeds. Open it
                            to read the reasons and edit.
                          </small>
                        )}
                        {x.kind === "reaction" && x.excerpt && (
                          <div className={excerptStyle + " max-desktop:hidden"}>
                            {x.excerpt}
                          </div>
                        )}
                        {x.reason && (
                          <>
                            <blockquote className="font-serif text-label leading-help text-body italic desktop:border-l-3 desktop:border-line-strong desktop:px-3 desktop:py-2 desktop:text-base desktop:leading-help">
                              “{x.reason}”
                            </blockquote>
                            <small>
                              Only you and moderators see this.
                              <span className="max-desktop:hidden">
                                {" "}
                                The reader who sent it stays anonymous to you.
                              </span>
                            </small>
                          </>
                        )}
                        {(x.kind === "reaction" || x.kind === "follow") && (
                          <div className="notice-meta flex items-center text-caption text-muted desktop:gap-2 desktop:text-secondary">
                            {x.reactions?.top?.map((kind) => (
                              <span
                                className="desktop:grid desktop:size-6.5 desktop:place-items-center desktop:rounded-full desktop:bg-card desktop:text-sm desktop:leading-normal desktop:ring-1 desktop:ring-line desktop:not-first:-ml-3.5"
                                key={kind.id}
                              >
                                {kind.emoji}
                              </span>
                            ))}
                            {x.reactions?.summary}
                            {timestamp}
                          </div>
                        )}
                        {x.kind === "new_track" && x.prompt === "open" && (
                          <Row className="gap-2">
                            <ApiButton
                              action={() =>
                                client.POST("/api/v1/follow-prompts/{track}", {
                                  params: { path: { track: x.track!.id! } },
                                  body: { add: true },
                                })
                              }
                              variant="primary"
                              className="h-11 rounded-input leading-ui desktop:h-9 desktop:rounded-button desktop:px-3.5 desktop:text-caption"
                              pending="Adding…"
                              onSuccess={() =>
                                capture("follow_changed", {
                                  ...authorProperties(x.actors?.[0]),
                                  track_id: x.track?.id,
                                  mode: "selected",
                                })
                              }
                              success="Added to your feed"
                            >
                              <span className="max-desktop:hidden">
                                Add to my feed
                              </span>
                              <span className="desktop:hidden">Add track</span>
                            </ApiButton>
                            <ApiButton
                              action={() =>
                                client.POST("/api/v1/follow-prompts/{track}", {
                                  params: { path: { track: x.track!.id! } },
                                  body: { add: false },
                                })
                              }
                              variant="ghost"
                              className="h-11 rounded-input px-3 leading-ui font-medium desktop:h-9 desktop:rounded-button desktop:text-caption"
                              pending="Dismissing…"
                              success="Dismissed"
                            >
                              Not now
                            </ApiButton>
                          </Row>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              {(!isNew || all.every((item) => item.new)) && showOlder}
            </div>
          </section>
        );
      })}
      {!n.items?.length && (
        <EmptyState icon={Bell} title="No notifications yet." />
      )}
      {all.some((item) => item.kind === "trust_level") && (
        <p className={footerNote}>
          Only you see your trust level.
          <span className="max-desktop:hidden">
            {" "}
            It never shows as a number.
          </span>
        </p>
      )}
      <p className={footerNote}>
        Notifications older than 90 days are cleared.
      </p>
      <aside className="max-desktop:hidden" aria-label="Notification settings">
        {settings}
        <footer className="mx-1 mt-4 grid gap-2 text-caption leading-normal text-secondary">
          <p>
            No emails and no push for now. Everything waits here, and the dot on
            the bell clears when you open this page.
          </p>
          <p>
            New kukis from tracks you follow are in your{" "}
            <TextLink className="text-content hover:text-content" to="/">
              feed
            </TextLink>
            , not here.
          </p>
        </footer>
      </aside>
    </div>
  );
}

function TrustNotice({ item, focus }: { item: Notice; focus: boolean }) {
  const { level, why, up, until } = item.trust!;
  const tier = ["", "Rebuilding", "Steady", "Trusted"][level ?? 0];
  const icon = ["", "🌧️", "🌤️", "☀️"][level ?? 0];
  const regained = why === "unfold" || why === "expired";
  const description = {
    fold:
      level === 1
        ? "Another kuki was folded, so your reactions count for less for now."
        : "Readers folded one of your kukis, and that lowered your trust.",
    unfold:
      "Readers unfolded your kuki after your edit, so its trust came back. Your reactions count as before.",
    expired: "The fold no longer affects your trust.",
    break:
      "You haven’t posted a kuki in over 60 days, so your trust drifted back. It stops as soon as you post.",
    gain: "Months of weekly kukis that members reacted to and saved got you here. Your reactions now count for more.",
  };

  function renderRecovery() {
    if (level === 1) {
      return "Each fold’s trust comes back when the kuki unfolds, or after 90 days. Editing it is the fastest way back.";
    }

    return (
      "The trust comes back when it unfolds, or " +
      (until
        ? "on " +
          new Date(until).toLocaleDateString("en", {
            month: "long",
            day: "numeric",
            timeZone: "UTC",
          }) +
          " at the latest."
        : "after 90 days.")
    );
  }

  return (
    <li
      className={noticeRow}
      data-new={!!item.new}
      tabIndex={focus ? -1 : undefined}
      ref={focus ? focusOnMount : undefined}
    >
      <div
        className={actorsStyle + " bg-soft text-lg leading-ui"}
        aria-hidden="true"
      >
        {icon}
        <b
          className="absolute -right-0.5 -bottom-0.5 grid size-4.5 place-items-center rounded-full border border-line bg-card text-xs leading-ui font-semibold data-up:bg-success-bg data-up:text-success"
          data-up={up || undefined}
        >
          {up ? "↑" : "↓"}
        </b>
      </div>
      <div className={noticeCopy + " desktop:pr-7"}>
        <div>
          <strong>
            {regained ? "You’re back to" : "You’re now"} {icon} {tier}
          </strong>
          <time
            className="text-caption text-muted desktop:absolute desktop:right-5 desktop:leading-ui"
            dateTime={item.at}
          >
            {relativeDate(item.at)}
          </time>
        </div>
        <p className="text-sm leading-copy desktop:leading-normal text-body">
          {description[why ?? "gain"]}
        </p>
        {item.post_id && (item.post_title || item.excerpt) && (
          <TextLink className={excerptStyle} to={"/p/" + item.post_id}>
            {item.post_title || item.excerpt}
          </TextLink>
        )}
        {why === "fold" && <small>{renderRecovery()}</small>}
        {why === "break" && (
          <TextLink
            className="self-start rounded-input border border-line px-3.5 py-2 font-semibold text-ink"
            to="/write"
          >
            Post a kuki
          </TextLink>
        )}
      </div>
    </li>
  );
}
