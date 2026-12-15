import { SlidersHorizontal, Bell, CheckCircle2, Trash2 } from "lucide-react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import type { Schema } from "../api/types";
import { ApiButton, ApiForm } from "../components/api-form";
import { PostContent } from "../components/post-content";
import { Pagination, date } from "../components/posts";
import {
  Avatar,
  Button,
  Dialog,
  Checkbox,
  Heading,
  Row,
  Stack,
  Text,
  TextLink,
} from "../components/ui";
import { metadata } from "../meta";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    return result(
      api(request).GET("/api/v1/notifications", {
        params: {
          query: {
            cursor:
              new URL(request.url).searchParams.get("cursor") || undefined,
          },
        },
      }),
    );
  });
export const meta = () =>
  metadata(
    "Notifications · kukijar",
    "Reactions, follows and invites. Grouped, never counted.",
    undefined,
    true,
  );
function sentence(n: Schema<"Notification">) {
  const actors =
    (n.actors || []).map((a) => a.name).join(", ") +
    (n.has_more ? " and others" : "");
  switch (n.kind) {
    case "reaction":
      return actors + " reacted to your kuki";
    case "follow":
      return actors + " started following " + n.track?.title;
    case "new_track":
      return actors + " started a new track: " + n.track?.title;
    case "invite_accepted":
      return actors + " accepted your invite and joined kukijar";
    case "slop":
      return "A reader marked your kuki as slop";
    case "folded":
      return "Readers folded your kuki";
    case "probation_ended":
      return "Your probation is over. Your kukis now show on Explore and topic pages, and you have invites to give.";
    case "trust_level":
      return (
        "Your standing is now " +
        (["", "Rebuilding", "Steady", "Trusted"][n.trust?.level || 0] ||
          "updated")
      );
    case "posting_open":
      return "You can post on kukijar";
    case "club_request":
      return actors + " asked to join " + n.read?.title;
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
export default function Notifications() {
  const n = useLoaderData<typeof loader>();
  const settings = (
    <ApiForm
      submit={(form) =>
        client.PUT("/api/v1/notifications/settings", {
          body: {
            reactions: form.has("reactions"),
            follows: form.has("follows"),
            new_tracks: form.has("new_tracks"),
          },
        })
      }
    >
      <Stack>
        <Heading level={2}>Notify me about</Heading>
        <Checkbox
          label="Reactions to my kukis"
          name="reactions"
          defaultChecked={n.settings?.reactions}
        />
        <Checkbox
          label="New followers"
          name="follows"
          defaultChecked={n.settings?.follows}
        />
        <Checkbox
          label="New tracks from people I follow"
          name="new_tracks"
          defaultChecked={n.settings?.new_tracks}
        />
        <Text muted>Invites, access and moderation — Always on</Text>
        <Button type="submit">Save settings</Button>
      </Stack>
    </ApiForm>
  );
  return (
    <div className="notifications-page">
      <header>
        <h1>Notifications</h1>
        <p>Reactions, follows and invites. Grouped, never counted.</p>
        <Dialog
          sheet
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
        </Dialog>
      </header>
      {[true, false].map((isNew) => {
        const items = n.items?.filter((item) => !!item.new === isNew);
        if (!items?.length) {
          return null;
        }
        return (
          <section key={String(isNew)}>
            <h2>
              {isNew ? (
                <>
                  New<span> since your last visit</span>
                </>
              ) : (
                "Earlier"
              )}
            </h2>
            <ul>
              {items.map((x) => {
                const path = x.read
                  ? "/reads/" + x.read.slug + (x.chapter ? "/" + x.chapter : "")
                  : x.post_id
                    ? "/p/" + x.post_id
                    : x.track?.handle
                      ? `/@${x.track.handle}/${x.track.slug}`
                      : "/rules";
                return (
                  <li key={x.id} data-new={isNew}>
                    <div className="notice-actors" aria-hidden="true">
                      {x.actors?.length ? (
                        x.actors
                          .slice(0, 2)
                          .map((actor) => (
                            <Avatar
                              key={actor.handle}
                              person={actor}
                              tint
                              size="small"
                            />
                          ))
                      ) : x.kind === "slop" ? (
                        <Trash2 size={18} />
                      ) : x.kind === "probation_ended" ? (
                        <CheckCircle2 size={18} />
                      ) : (
                        <Bell size={18} />
                      )}
                    </div>
                    <div className="notice-copy">
                      <TextLink to={path}>{sentence(x)}</TextLink>
                      {x.post_html && (
                        <div className="notice-excerpt">
                          <PostContent html={x.post_html} />
                        </div>
                      )}
                      {x.reason && (
                        <>
                          <blockquote>“{x.reason}”</blockquote>
                          <small>
                            Only you and moderators see this. The reader who
                            sent it stays anonymous to you.
                          </small>
                        </>
                      )}
                      <div className="notice-meta">
                        {x.reactions?.top?.map((kind) => (
                          <span key={kind.id}>{kind.emoji}</span>
                        ))}
                        {x.reactions?.summary}
                        <time dateTime={x.at}>{date(x.at)}</time>
                      </div>
                      {x.kind === "new_track" && x.prompt === "open" && (
                        <Row>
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
                            Add to my feed
                          </ApiButton>
                          <ApiButton
                            action={() =>
                              client.POST("/api/v1/follow-prompts/{track}", {
                                params: { path: { track: x.track!.id! } },
                                body: { add: false },
                              })
                            }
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
      <p>Notifications older than 90 days are cleared.</p>
      <aside>{settings}</aside>
    </div>
  );
}
