import { BookOpen, Plus } from "lucide-react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, appOrigin, result } from "../../api/http.server";
import { EmptyState, LinkButton } from "../../components/ui";
import { metadata } from "../../meta";
import { ReadCard } from "./components/read-card";

export const loader = ({ request }: LoaderFunctionArgs) =>
    page(async () => ({
        reads: await result(api(request).GET("/api/v1/reads")),
        url: appOrigin(request) + "/reads",
    }));

export const meta = ({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) =>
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
                    Read a book together, one chapter at a time. Each reader posts to their own
                    track.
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
                    {reads[group]?.map((read) => (
                        <ReadCard key={read.slug} read={read} group={group} />
                    ))}
                    {!reads[group]?.length && (
                        <EmptyState icon={BookOpen} title="No reads here yet." />
                    )}
                </section>
            ))}
            <p className="text-caption leading-normal text-muted">
                Only reads with open places show here. Full and finished reads stay readable from
                their own page.
            </p>
        </div>
    );
}
