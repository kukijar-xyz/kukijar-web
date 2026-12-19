import { capture } from "../../analytics";
import { useEffect } from "react";
import { SearchIcon } from "lucide-react";
import { DomUtils, parseDocument } from "htmlparser2";
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { RailSearch } from "../../components/shell/rail-search";
import { EmptyState, TabLink, TextLink } from "../../components/ui";
import { metadata } from "../../meta";
import { SectionTitle } from "./components/section-title";
import { TopicResult } from "./components/topic-result";
import { TrackResult } from "./components/track-result";
import { PersonResult } from "./components/person-result";
import { KukiResult } from "./components/kuki-result";
import { resultHeading, resultSection } from "./utils/styles";

const filters = {
    "": "All",
    tracks: "Tracks",
    kukis: "Kukis",
    people: "People",
    topics: "Topics",
};

export const loader = ({ request }: LoaderFunctionArgs) =>
    page(async () => {
        await requireViewer(request);
        const params = new URL(request.url).searchParams;
        const query = (params.get("q") || "").trim();
        const type = (params.get("type") || "") as keyof typeof filters;

        const { kukis, ...results } = await result(
            api(request).GET("/api/v1/search", {
                params: { query: { q: query, type: type || undefined } },
            }),
        );

        return {
            query,
            type,
            ...results,
            kukis: kukis?.map(({ html, ...post }) => ({
                ...post,
                excerpt: DomUtils.innerText(parseDocument(html || "").children).trim(),
            })),
        };
    });

export const meta = () => metadata("Search · kukijar", "Search tracks, topics, people.");

export default function Search() {
    const {
        query,
        type,
        tracks = [],
        people = [],
        topics = [],
        kukis = [],
        suggest = [],
    } = useLoaderData<typeof loader>();

    const resultCount = kukis.length + people.length + topics.length + tracks.length;

    useEffect(() => {
        if (query && Object.hasOwn(filters, type)) {
            capture("search_performed", { kind: type, result_count: resultCount });
        }
    }, [query, type]);

    const url = (value: string) =>
        "?" + new URLSearchParams(value ? { q: query, type: value } : { q: query });

    const empty = !tracks.length && !topics.length && !kukis.length && !people.length;

    let searchTitle = "Search tracks, topics, people and kukis";

    if (query) {
        searchTitle = `Nothing matches “${query}”`;
    }

    return (
        <section className="search-page flex flex-col gap-4.5 leading-ui wrap-anywhere desktop:gap-5">
            <h1 className="text-display font-bold tracking-heading max-desktop:sr-only">
                {query ? `Results for “${query}”` : "Search"}
            </h1>
            <header className="border-b border-line max-desktop:-mx-3 max-desktop:-mb-1 max-desktop:bg-subtle">
                <div className="discovery-search flex items-center gap-1 full:hidden max-desktop:pt-2.5 max-desktop:pr-2 max-desktop:pb-1 max-desktop:pl-3 desktop:mb-3.5">
                    <RailSearch />
                    <Link className="px-2 text-label font-medium" to="/explore">
                        Cancel
                    </Link>
                </div>
                <nav
                    className="flex gap-5 overflow-x-auto max-desktop:px-4 desktop:gap-5.5"
                    aria-label="Result type"
                >
                    {Object.entries(filters).map(([value, label]) => (
                        <TabLink
                            className="flex h-10.75 items-center border-b-2 border-transparent px-0.5 text-label font-semibold text-muted desktop:h-11"
                            key={value}
                            aria-current={type === value ? "page" : undefined}
                            to={url(value)}
                        >
                            {label}
                        </TabLink>
                    ))}
                </nav>
                <p className="mt-2.75 mb-2.5 text-caption text-muted max-desktop:hidden">
                    Best match first · tracks ranked by effort, not popularity
                </p>
            </header>
            {empty && (
                <EmptyState icon={SearchIcon} role="status" title={searchTitle}>
                    {query && <p>Try a shorter word or the broader subject.</p>}
                    {suggest.map((topic) => (
                        <Link
                            key={topic.slug}
                            to={"?" + new URLSearchParams({ q: topic.name || "" })}
                        >
                            {topic.name}
                        </Link>
                    ))}
                    <TextLink to="/explore">Browse all topics in Explore</TextLink>
                </EmptyState>
            )}
            {!!topics.length && (
                <section className={resultSection}>
                    <h2 className={resultHeading}>Topics</h2>
                    <div className="flex flex-wrap gap-2 max-desktop:flex-col desktop:gap-2.5">
                        {topics.map((topic) => (
                            <TopicResult key={topic.slug} topic={topic} query={query} />
                        ))}
                    </div>
                </section>
            )}
            {!!tracks.length && (
                <section className={resultSection}>
                    <SectionTitle
                        title={filters.tracks}
                        kind="tracks"
                        to={type ? undefined : url("tracks")}
                    />
                    <div className="result-tracks flex flex-col text-label max-desktop:gap-2 desktop:rounded-card desktop:border desktop:border-line desktop:bg-card">
                        {tracks.map((track) => (
                            <TrackResult key={track.id} track={track} query={query} />
                        ))}
                    </div>
                </section>
            )}
            {!!people.length && (
                <section className={resultSection}>
                    <SectionTitle
                        title={filters.people}
                        kind="people"
                        to={type ? undefined : url("people")}
                    />
                    {people.map((person) => (
                        <PersonResult key={person.handle} person={person} query={query} />
                    ))}
                </section>
            )}
            {!!kukis.length && (
                <section className={resultSection}>
                    <SectionTitle
                        title={filters.kukis}
                        kind="kukis"
                        to={type ? undefined : url("kukis")}
                    />
                    {kukis.map((post) => (
                        <KukiResult key={post.id} post={post} query={query} />
                    ))}
                </section>
            )}
        </section>
    );
}
