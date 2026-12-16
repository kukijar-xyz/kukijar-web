import { useMutation } from "@tanstack/react-query";
import { Fragment, useId, useState } from "react";
import { SlidersHorizontal, Bell, CheckCircle2, Trash2 } from "lucide-react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import type { Schema } from "../api/types";
import { ApiButton } from "../components/api-form";
import { DomUtils, parseDocument } from "htmlparser2";
import { Pagination, relativeDate } from "../components/posts";
import {
  Avatar,
  Button,
  Dialog,
  Switch,
  Status,
  Row,
  Text,
  TextLink,
} from "../components/ui";
import { metadata } from "../meta";

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    const data = await result(
      api(request).GET("/api/v1/notifications", {
        params: {
          query: {
            cursor:
              new URL(request.url).searchParams.get("cursor") || undefined,
          },
        },
      }),
    );

    return {
      ...data,
      items: data.items?.map(({ post_html, ...item }: Notice) => ({
        ...item,
        excerpt: post_html
          ? DomUtils.innerText(parseDocument(post_html).children).trim()
          : undefined,
      })),
    };
  });

type Notice = Schema<"Notification"> & {
  post_title?: string;
  excerpt?: string;
};

export const meta = () =>
  metadata(
    "Notifications · kukijar",
    "Reactions, follows and invites. Grouped, never counted.",
    undefined,
    true,
  );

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
          {actors} reacted to <span className="notice-long">your kuki</span>
          <strong className="notice-short">{n.post_title}</strong>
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
          {actors} started <span className="notice-long">a new track: </span>
          <strong>{n.track?.title}</strong>
          {n.prompt === "open" && (
            <>
              <span className="notice-long">
                . You follow only some of their tracks, so it isn’t in your feed
                yet.
              </span>
              <span className="notice-short">. Add it to your feed?</span>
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
          A reader marked <span className="notice-long">your kuki </span>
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
          <span className="notice-long">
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
    <div className="notice-preference">
      <div>
        <label htmlFor={id}>{label}</label>
        <small id={id + "-help"}>{help}</small>
      </div>
      <Switch id={id} aria-describedby={id + "-help"} {...props} />
    </div>
  );
}

export default function Notifications() {
  const n = useLoaderData<typeof loader>();
  const [open, setOpen] = useState(false);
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

  function renderSaveStatus() {
    if (!saved) {
      return "Notification settings are unavailable.";
    }

    if (save.isPaused) {
      return "You’re offline. Waiting for a connection…";
    }

    if (save.isPending) {
      return "Saving…";
    }

    return null;
  }

  const settings = (
    <div className="notice-settings" aria-busy={save.isPending}>
      <h2>Notify me about</h2>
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
      <div className="notice-preference">
        <div>
          Invites, access and moderation
          <small>Slop reasons, folded kukis, probation and invites.</small>
        </div>
        <strong>Always on</strong>
      </div>
      <Status
        error={save.isError || !saved}
        errorTitle="Couldn’t save notification settings"
      >
        {save.error?.message || renderSaveStatus()}
      </Status>
    </div>
  );

  return (
    <div className="notifications-page">
      <header>
        <h1>Notifications</h1>
        <p>Reactions, follows and invites. Grouped, never counted.</p>
        <Dialog
          sheet
          open={open}
          onOpenChange={setOpen}
          title="Notification settings"
          trigger={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Notification settings"
            >
              <SlidersHorizontal size={18} />
            </Button>
          }
        >
          {settings}
          <p>
            No emails or push for now. New kukis are in your feed, not here.
          </p>
          <Button
            variant="primary"
            disabled={save.isPending}
            onClick={() => setOpen(false)}
          >
            Done
          </Button>
        </Dialog>
      </header>
      {[true, false].map((isNew) => {
        const items = n.items?.filter((item) => !!item.new === isNew);
        if (!items?.length) {
          return null;
        }

        function renderGroupTitle() {
          if (isNew) {
            return (
              <>
                New<span> since your last visit</span>
              </>
            );
          }

          return "Earlier";
        }

        return (
          <section key={String(isNew)}>
            <h2>{renderGroupTitle()}</h2>
            <ul>
              {items.map((x) => {
                if (x.kind === "trust_level" && x.trust) {
                  return <TrustNotice key={x.id} item={x} />;
                }

                const timestamp = (
                  <time dateTime={x.at}>{relativeDate(x.at)}</time>
                );

                let path;
                if (x.read) {
                  path =
                    "/reads/" +
                    x.read.slug +
                    (x.chapter ? "/" + x.chapter : "");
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
                      <small className="notice-long">
                        {x.actors[0].tracks.join(" · ")}
                      </small>
                    );
                  }

                  return null;
                }

                return (
                  <li key={x.id} data-new={isNew}>
                    <div className="notice-actors" aria-hidden="true">
                      {renderActors()}
                    </div>
                    <div className="notice-copy">
                      <div>
                        <TextLink to={path}>{sentence(x)}</TextLink>
                        {x.kind !== "reaction" &&
                          x.kind !== "follow" &&
                          timestamp}
                      </div>
                      {renderDetails()}
                      {x.kind === "folded" && (
                        <small>
                          It stays on your track, collapsed in feeds. Open it to
                          read the reasons and edit.
                        </small>
                      )}
                      {x.kind === "reaction" && x.excerpt && (
                        <div className="notice-excerpt">{x.excerpt}</div>
                      )}
                      {x.reason && (
                        <>
                          <blockquote>“{x.reason}”</blockquote>
                          <small>
                            Only you and moderators see this.
                            <span className="notice-long">
                              {" "}
                              The reader who sent it stays anonymous to you.
                            </span>
                          </small>
                        </>
                      )}
                      {(x.kind === "reaction" || x.kind === "follow") && (
                        <div className="notice-meta">
                          {x.reactions?.top?.map((kind) => (
                            <span key={kind.id}>{kind.emoji}</span>
                          ))}
                          {x.reactions?.summary}
                          {timestamp}
                        </div>
                      )}
                      {x.kind === "new_track" && x.prompt === "open" && (
                        <Row className="notice-prompt">
                          <ApiButton
                            action={() =>
                              client.POST("/api/v1/follow-prompts/{track}", {
                                params: { path: { track: x.track!.id! } },
                                body: { add: true },
                              })
                            }
                            variant="primary"
                            pending="Adding…"
                            success="Added to your feed"
                          >
                            <span className="notice-long">Add to my feed</span>
                            <span className="notice-short">Add track</span>
                          </ApiButton>
                          <ApiButton
                            action={() =>
                              client.POST("/api/v1/follow-prompts/{track}", {
                                params: { path: { track: x.track!.id! } },
                                body: { add: false },
                              })
                            }
                            variant="ghost"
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
          </section>
        );
      })}
      {!n.items?.length && <Text muted>No notifications yet.</Text>}
      <Pagination next={n.next} />
      {n.items?.some((item) => item.kind === "trust_level") && (
        <p>
          Only you see your trust level.
          <span className="notice-long"> It never shows as a number.</span>
        </p>
      )}
      <p>Notifications older than 90 days are cleared.</p>
      <aside aria-label="Notification settings">
        {settings}
        <footer>
          <p>
            No emails and no push for now. Everything waits here, and the dot on
            the bell clears when you open this page.
          </p>
          <p>
            New kukis from tracks you follow are in your{" "}
            <TextLink to="/">feed</TextLink>, not here.
          </p>
        </footer>
      </aside>
    </div>
  );
}

function TrustNotice({ item }: { item: Notice }) {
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
    <li className="trust-notice" data-new={!!item.new}>
      <div className="notice-actors" aria-hidden="true">
        {icon}
        <b data-up={up}>{up ? "↑" : "↓"}</b>
      </div>
      <div className="notice-copy">
        <div>
          <strong>
            {regained ? "You’re back to" : "You’re now"} {icon} {tier}
          </strong>
          <time dateTime={item.at}>{relativeDate(item.at)}</time>
        </div>
        <p>{description[why ?? "gain"]}</p>
        {item.post_id && (item.post_title || item.excerpt) && (
          <TextLink className="notice-excerpt" to={"/p/" + item.post_id}>
            {item.post_title || item.excerpt}
          </TextLink>
        )}
        {why === "fold" && <small>{renderRecovery()}</small>}
        {why === "break" && <TextLink to="/write">Post a kuki</TextLink>}
      </div>
    </li>
  );
}
