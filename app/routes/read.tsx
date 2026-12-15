import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { BookCover } from "../components/book-cover";
import { date } from "../components/posts";
import type { Schema } from "../api/types";
import {
  Link,
  useSearchParams,
  useLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { ApiButton, ApiForm } from "../components/api-form";
import {
  Avatar,
  Button,
  Card,
  Dialog,
  Confirm,
  Field,
  Heading,
  Input,
  LinkButton,
  Row,
  Stack,
  Text,
  Textarea,
  TextLink,
} from "../components/ui";
import { metadata } from "../meta";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => ({
    read: await result(
      api(request).GET("/api/v1/reads/{slug}", {
        params: { path: { slug: params.slug! } },
      }),
    ),
    url: appOrigin(request) + "/reads/" + params.slug,
  }));
export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    (data?.read.title || "Read") + " · kukijar",
    "Read together, one chapter at a time.",
    data?.url,
  );
export default function Read() {
  const { read: r } = useLoaderData<typeof loader>();
  const [search] = useSearchParams();
  const [all, setAll] = useState(false);
  const [join, setJoin] = useState(false);
  const chapters = r.chapter_list ?? [];
  const current = chapters.find((c) => c.n === r.current);
  const first = r.host?.name?.split(" ")[0] || "The host";
  const path = "/reads/" + r.slug;
  if (r.state === "host" && search.has("host")) {
    return <Host read={r} />;
  }
  return (
    <div className="club-page">
      <Link className="club-back" to="/reads">
        <ChevronLeft size={22} />
        Book club
      </Link>
      <header className="club-info">
        <BookCover book={r} />
        <span>Book club</span>
        {r.host && (
          <Link className="club-host" to={"/@" + r.host.handle}>
            <Avatar size="small" person={r.host} tint />
            Hosted by {r.host.name}
          </Link>
        )}
        <h1>{r.title}</h1>
        <p>{r.authors}</p>
        <p>
          A chapter every {r.pace_days === 14 ? "2 weeks" : "week"},{" "}
          {date(r.starts_on)} to {date(r.ends_on)}.{" "}
          {current && <strong>Now: {current.title}.</strong>}
        </p>
        <div className="club-actions">
          {r.state === "host" && (
            <LinkButton variant="primary" to="?host=requests">
              Host tools
            </LinkButton>
          )}
          {r.state === "none" && !r.ended && (
            <Dialog
              sheet
              open={join}
              onOpenChange={setJoin}
              trigger={<Button variant="primary">Join this read</Button>}
              title="Join this read"
              description={
                first +
                " reads your answer and approves members. As a member you get your own track with the " +
                r.chapters +
                " chapters as its roadmap. Kukis you post to a chapter also show on that chapter’s page."
              }
            >
              <ApiForm
                className="join-form"
                submit={(form) =>
                  client.POST("/api/v1/reads/{slug}/requests", {
                    params: { path: { slug: r.slug! } },
                    body: {
                      answer: String(form.get("answer")),
                      track_name: String(form.get("track_name")),
                    },
                  })
                }
                pending="Sending request…"
                success=""
                onSuccess={() => setJoin(false)}
              >
                <small>{first} asks</small>
                <Field
                  id="answer"
                  label={r.question || "Why would you like to join?"}
                  help={
                    "Only " +
                    first +
                    " sees your answer. It is deleted after the decision."
                  }
                >
                  <Textarea
                    id="answer"
                    name="answer"
                    required
                    maxLength={1000}
                  />
                </Field>
                <Field id="track" label="Track name">
                  <Input
                    id="track"
                    name="track_name"
                    defaultValue={"Reading " + r.title?.slice(0, 72)}
                    required
                    maxLength={80}
                  />
                </Field>
                <div>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setJoin(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary">
                    Send request
                  </Button>
                </div>
              </ApiForm>
            </Dialog>
          )}
          {r.state === "pending" && (
            <strong>Your request is with the host.</strong>
          )}
          {r.state === "full" && <strong>This read is full.</strong>}
          {r.ended && <strong>This read has ended.</strong>}
          <span>
            {r.members} reading · {r.cap} places
          </span>
        </div>
      </header>
      <section className="club-chapters">
        <h2>
          Chapters <span>{chapters.length}</span>
        </h2>
        {chapters
          .slice(0, all ? undefined : Math.max(8, r.current ?? 0))
          .map((c) => (
            <Link
              key={c.id}
              to={path + "/" + c.n}
              aria-current={c.n === r.current ? "step" : undefined}
            >
              <span>{c.n}</span>
              <div>
                {c.title}
                {c.n === r.current && <b>This week</b>}
              </div>
              {c.open ? (
                <strong>
                  🍪 {c.kukis ?? 0}
                  <span> {c.kukis === 1 ? "kuki" : "kukis"}</span>
                </strong>
              ) : (
                <small>Opens {date(c.opens_on)}</small>
              )}
            </Link>
          ))}
        {chapters.length > Math.max(8, r.current ?? 0) && !all && (
          <button onClick={() => setAll(true)}>
            Show all {chapters.length} chapters
          </button>
        )}
        <p>
          Members post to their own track. Kukis on a chapter show on its page.
        </p>
      </section>
      {r.state === "member" && (
        <ApiButton
          pending="Leaving…"
          action={() =>
            client.POST("/api/v1/reads/{slug}/leave", {
              params: { path: { slug: r.slug! } },
            })
          }
        >
          Leave read
        </ApiButton>
      )}
    </div>
  );
}

function Host({ read: r }: { read: Schema<"ReadPage"> }) {
  return (
    <Stack>
      <Link to={"/reads/" + r.slug}>See the club page</Link>{" "}
      <Heading level={2}>Host tools</Heading>
      <LinkButton to={"/reads/" + r.slug + "/chapters/edit"}>
        Edit chapters
      </LinkButton>
      <Heading level={2}>Requests</Heading>
      {r.requests?.map((q) => (
        <Card key={q.user_id}>
          <Stack>
            <TextLink to={"/@" + q.handle}>{q.name}</TextLink>
            <Text>{q.answer}</Text>
            {q.again && <Text muted>A second decline is final.</Text>}
            <Row>
              <ApiButton
                action={() =>
                  client.POST("/api/v1/reads/{slug}/requests/{user}/approve", {
                    params: { path: { slug: r.slug!, user: q.user_id! } },
                  })
                }
                pending="Approving…"
                success="Approved"
              >
                Approve
              </ApiButton>
              <ApiButton
                action={() =>
                  client.POST("/api/v1/reads/{slug}/requests/{user}/decline", {
                    params: { path: { slug: r.slug!, user: q.user_id! } },
                  })
                }
                pending="Declining…"
                success="Declined"
              >
                Decline
              </ApiButton>
            </Row>
          </Stack>
        </Card>
      ))}
      <Heading level={2}>Members</Heading>
      {r.people?.map((p) => (
        <Card key={p.user_id}>
          <Row className="justify-between">
            <TextLink to={"/@" + p.handle}>{p.name}</TextLink>
            {!p.host && (
              <Confirm
                title={"Remove " + p.name + "?"}
                description="Their kukis stay on their track. They lose access to this read."
                trigger={<Button>Remove</Button>}
              >
                <ApiButton
                  action={() =>
                    client.DELETE("/api/v1/reads/{slug}/members/{user}", {
                      params: { path: { slug: r.slug!, user: p.user_id! } },
                    })
                  }
                  pending="Saving…"
                  success="Saved"
                >
                  Remove member
                </ApiButton>
              </Confirm>
            )}
          </Row>
        </Card>
      ))}
      {!r.ended && (
        <Confirm
          title="End the read early?"
          description="Every chapter opens today and requests close. Tracks, kukis and chapter pages stay. You can’t undo it."
          trigger={<Button>End read</Button>}
        >
          <ApiButton
            action={() =>
              client.POST("/api/v1/reads/{slug}/end", {
                params: { path: { slug: r.slug! } },
              })
            }
            pending="Saving…"
            success="Saved"
          >
            End read
          </ApiButton>
        </Confirm>
      )}
    </Stack>
  );
}
