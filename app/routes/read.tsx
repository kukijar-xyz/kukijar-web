import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { BookCover } from "../components/book-cover";
import { date } from "../components/posts";
import { Host } from "../components/host";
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
  Dialog,
  Field,
  Input,
  LinkButton,
  Textarea,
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
  const reduced = useReducedMotion();
  const [showAllHeight, setShowAllHeight] = useState<number>();
  const [join, setJoin] = useState(false);
  const chapters = r.chapter_list ?? [];
  const current = chapters.find((c) => c.n === r.current);
  const first = r.host?.name?.split(" ")[0] || "The host";
  const path = "/reads/" + r.slug;
  if (r.state === "host" && search.has("host")) {
    return <Host read={r} />;
  }

  const visibleCount = Math.max(8, r.current ?? 0);

  function renderChapter(c: (typeof chapters)[number]) {
    return (
      <Link
        key={c.id}
        prefetch="intent"
        to={path + "/" + c.n}
        aria-current={c.n === r.current ? "step" : undefined}
      >
        <span>{c.n}</span>
        <div>
          {c.title}
          {c.n === r.current && <b>This week</b>}
        </div>
        {c.open && c.kukis != null && c.kukis > 0 && (
          <strong>
            🍪 {c.kukis}
            <span> {c.kukis === 1 ? "kuki" : "kukis"}</span>
          </strong>
        )}
        {!c.open && <small>Opens {date(c.opens_on)}</small>}
      </Link>
    );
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
          <Link
            className="club-host"
            prefetch="intent"
            to={"/@" + r.host.handle}
          >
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
              className="join-read"
              description={
                <>
                  {" "}
                  {first} reads your answer and approves members.{" "}
                  <span>As a member you</span>
                  <span>You</span> get your own track with the {r.chapters}{" "}
                  chapters as its roadmap.
                  <span>
                    {" "}
                    Kukis you post to a chapter also show on that chapter's
                    page.
                  </span>
                </>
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
                    <>
                      Only {first} sees your answer.
                      <span> It is deleted after the decision.</span>
                    </>
                  }
                >
                  <Textarea
                    id="answer"
                    rows={3}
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
        {chapters.slice(0, visibleCount).map(renderChapter)}
        {showAllHeight != null && (
          <m.div
            initial={reduced ? false : { height: showAllHeight, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            transition={{ duration: reduced ? 0 : 0.25 }}
            style={{ overflow: "clip" }}
          >
            {chapters.slice(visibleCount).map(renderChapter)}
          </m.div>
        )}
        {chapters.length > visibleCount && showAllHeight == null && (
          <button
            onClick={(event) =>
              setShowAllHeight(event.currentTarget.offsetHeight)
            }
          >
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
