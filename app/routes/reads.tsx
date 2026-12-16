import { BookCover } from "../components/book-cover";
import { ArrowRight, Plus } from "lucide-react";
import { date } from "../components/posts";
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { Avatar, LinkButton, Text } from "../components/ui";
import { metadata } from "../meta";

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => ({
    reads: await result(api(request).GET("/api/v1/reads")),
    url: appOrigin(request) + "/reads",
  }));

export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    "Reads · kukijar",
    "Read a book together, one chapter at a time.",
    data?.url,
  );

export default function Reads() {
  const { reads } = useLoaderData<typeof loader>();

  return (
    <div className="reads-page">
      <header>
        <h1>Reads</h1>
        <p>
          Read a book together, one chapter at a time. Each reader posts to
          their own track.
        </p>
        <LinkButton variant="primary" to="/reads/new">
          <Plus size={14} />
          Start a read
        </LinkButton>
      </header>
      {(["soon", "underway"] as const).map((group) => (
        <section key={group}>
          <h2>
            {group === "soon" ? "Starting soon" : "Under way, still open"}
          </h2>
          {reads[group]?.map((read) => {
            const path = "/reads/" + read.slug;
            const joined = read.state === "host" || read.state === "member";

            let pace: string;
            if (read.pace_days === 7) {
              pace = "week";
            } else if (read.pace_days === 14) {
              pace = "2 weeks";
            } else {
              pace = read.pace_days + " days";
            }

            function renderSchedule() {
              if (group === "soon") {
                return `starts ${date(read.starts_on)}, a chapter every ${pace}`;
              }

              if (read.current) {
                return `now on chapter ${read.current}${read.chapters ? " of " + read.chapters : ""}`;
              }

              return "under way";
            }

            return (
              <article key={read.slug}>
                <BookCover book={read} />
                <div className="read-title">
                  <Link prefetch="intent" to={path}>
                    {read.title}
                  </Link>
                  <span>{read.authors}</span>
                </div>
                <div className="read-host">
                  {read.host && <Avatar size="small" tint person={read.host} />}
                  <span>
                    {read.host && (
                      <>
                        Hosted by{" "}
                        <Link prefetch="intent" to={"/@" + read.host.handle}>
                          {read.host.name}
                        </Link>{" "}
                        ·{" "}
                      </>
                    )}
                    {renderSchedule()}
                  </span>
                </div>
                <div className="read-places">
                  <progress
                    aria-label="Places taken"
                    value={read.members}
                    max={read.cap}
                  />
                  {read.members} of {read.cap} places taken
                </div>
                <LinkButton variant="primary" prefetch="intent" to={path}>
                  {joined ? "Open" : "Join"}
                  <span> this read</span>
                  <ArrowRight size={15} />
                </LinkButton>
              </article>
            );
          })}
          {!reads[group]?.length && <Text muted>No reads here yet.</Text>}
        </section>
      ))}
      <p>
        Only reads with open places show here. Full and finished reads stay
        readable from their own page.
      </p>
    </div>
  );
}
