import { BookCover } from "../components/book-cover";
import { BookOpen, ArrowRight, Plus } from "lucide-react";
import { date } from "../components/posts";
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, appOrigin, result } from "../api/http.server";
import { EmptyState, Avatar, LinkButton } from "../components/ui";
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
    "Reads · Book clubs · kukijar",
    "Read a book together on kukijar, one chapter at a time. Each reader posts to their own track.",
    data?.url,
  );

export default function Reads() {
  const { reads } = useLoaderData<typeof loader>();

  return (
    <div className="reads-page grid gap-4.5 leading-ui desktop:gap-4">
      <header className="contents items-end gap-x-4 gap-y-1.5 desktop:grid desktop:grid-cols-reads-header">
        <h1 className="text-xl leading-16 font-bold tracking-heading text-ink max-desktop:-mx-3 max-desktop:-mt-3 max-desktop:h-16.25 max-desktop:border-b max-desktop:border-line max-desktop:bg-subtle max-desktop:px-4 desktop:text-title desktop:leading-ui desktop:tracking-tight">
          Reads
        </h1>
        <p className="col-start-1 text-sm leading-normal text-body max-desktop:mx-1 max-desktop:-mt-1 desktop:text-label">
          Read a book together, one chapter at a time. Each reader posts to
          their own track.
        </p>
        <LinkButton
          className="min-h-10 rounded-input px-3.5 max-desktop:absolute max-desktop:top-3 max-desktop:right-2 max-desktop:gap-1.5 desktop:col-start-2 desktop:row-span-2 desktop:row-start-1 desktop:min-h-10 desktop:px-4.5"
          variant="primary"
          to="/reads/new"
        >
          <Plus size={14} />
          Start a read
        </LinkButton>
      </header>
      {(["soon", "underway"] as const).map((group) => (
        <section className="grid gap-2.5 desktop:mt-2" key={group}>
          <h2 className="text-xs leading-ui font-semibold tracking-section text-muted uppercase max-desktop:pl-1">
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
              <article
                className="grid grid-cols-book items-start gap-x-3 gap-y-2.5 rounded-card border border-line bg-card px-4 py-3.5 desktop:grid-cols-read desktop:items-center desktop:gap-x-4.5 desktop:gap-y-1.25 desktop:px-5 desktop:py-4.5"
                key={read.slug}
              >
                <BookCover book={read} />
                <div className="grid gap-0.75 text-caption text-secondary desktop:gap-1.25 desktop:text-sm desktop:leading-ui">
                  <Link
                    className="text-base leading-title font-bold tracking-book text-content desktop:text-lg desktop:leading-title"
                    prefetch="intent"
                    to={path}
                  >
                    {read.title}
                  </Link>
                  <span>{read.authors}</span>
                </div>
                <div className="col-span-full flex items-start gap-1.5 text-caption leading-help text-body desktop:col-auto desktop:col-start-2 desktop:text-sm desktop:leading-help">
                  {read.host && <Avatar size="host" tint person={read.host} />}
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
                <div className="read-places col-span-full grid justify-items-start gap-1.5 self-start text-xs leading-ui text-secondary desktop:col-auto desktop:col-start-3 desktop:row-start-2 desktop:justify-items-end desktop:text-muted">
                  <progress
                    className="block h-1 w-full appearance-none overflow-hidden rounded-sm border-0 desktop:hidden"
                    aria-label="Places taken"
                    value={read.members}
                    max={read.cap}
                  />
                  {read.members} of {read.cap} places taken
                </div>
                <LinkButton
                  className="col-span-full mt-0.5 w-full self-end justify-self-end gap-0 rounded-input desktop:col-auto desktop:col-start-3 desktop:row-start-1 desktop:mt-0 desktop:w-24 desktop:min-h-9.5 desktop:gap-2"
                  variant="primary"
                  prefetch="intent"
                  to={path}
                >
                  {joined ? "Open" : "Join"}
                  <span className="whitespace-pre desktop:hidden">
                    {" this read"}
                  </span>
                  <ArrowRight className="ml-2 desktop:hidden" size={15} />
                </LinkButton>
              </article>
            );
          })}
          {!reads[group]?.length && (
            <EmptyState icon={BookOpen} title="No reads here yet." />
          )}
        </section>
      ))}
      <p className="text-caption leading-normal text-muted">
        Only reads with open places show here. Full and finished reads stay
        readable from their own page.
      </p>
    </div>
  );
}
