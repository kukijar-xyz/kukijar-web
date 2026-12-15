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
  Card,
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
  return (
    <Stack>
      <Heading>Notifications</Heading>
      <Text>Reactions, follows and invites. Grouped, never counted.</Text>
      {[true, false].map((isNew) => (
        <Stack key={String(isNew)}>
          <Heading level={2}>
            {isNew ? "New since your last visit" : "Earlier"}
          </Heading>
          {n.items
            ?.filter((x) => !!x.new === isNew)
            .map((x) => (
              <Card key={x.id}>
                <Stack>
                  <Row>
                    <Avatar person={x.actors?.[0]} />
                    <TextLink
                      to={
                        x.read
                          ? "/reads/" +
                            x.read.slug +
                            (x.chapter ? "/" + x.chapter : "")
                          : x.post_id
                            ? "/p/" + x.post_id
                            : x.track
                              ? `/@${x.track.handle}/${x.track.slug}`
                              : "/rules"
                      }
                    >
                      {sentence(x)}
                    </TextLink>
                  </Row>
                  <PostContent html={x.post_html} />
                  {x.reason && (
                    <>
                      <Text>{x.reason}</Text>
                      <Text muted>
                        Only you and moderators see this. The reader stays
                        anonymous to you.
                      </Text>
                    </>
                  )}
                  <Text muted>{date(x.at)}</Text>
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
                </Stack>
              </Card>
            ))}
        </Stack>
      ))}
      <Pagination next={n.next} />
      <Card>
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
      </Card>
      <Text muted>Notifications older than 90 days are cleared.</Text>
    </Stack>
  );
}
