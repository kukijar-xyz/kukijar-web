import { createHash } from "node:crypto";
import { capture } from "../../analytics";
import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useState } from "react";
import { BookOpen, ChevronLeft } from "lucide-react";
import { BookCover } from "../../components/book-cover";
import { date } from "../../dates";
import { Host } from "../../components/host";
import { Link, useSearchParams, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../../api/client";
import { page } from "../../api/forms.server";
import { api, appOrigin, result } from "../../api/http.server";
import { ApiButton } from "../../components/api-form";
import { Avatar, EmptyState, LinkButton } from "../../components/ui";
import { metadata } from "../../meta";
import { ChapterRow } from "./components/chapter-row";
import { JoinDialog } from "./components/join-dialog";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
    page(async () => {
        const read = await result(
            api(request).GET("/api/v1/reads/{slug}", {
                params: { path: { slug: params.slug! } },
            }),
        );

        const origin = appOrigin(request);

        const version = createHash("sha256")
            .update(
                JSON.stringify([
                    read.title,
                    read.authors,
                    read.cover_url,
                    read.starts_on,
                    read.pace_days,
                    read.chapters,
                    read.current,
                    read.ended,
                    read.chapter_list?.find((chapter) => chapter.n === read.current)?.title,
                    read.host?.name,
                    read.host?.handle,
                    read.host?.color,
                ]),
            )
            .digest("hex")
            .slice(0, 16);

        return {
            read,
            url: origin + "/reads/" + params.slug,
            image: origin + "/og/reads/" + params.slug + ".png?v=" + version,
        };
    });

export const meta = ({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) => {
    if (!data?.read.title) {
        return metadata("Book club · kukijar");
    }

    const { title, authors } = data.read;
    let description = "A book club reading " + title;

    if (authors) {
        description += " by " + authors;
    }

    return metadata(
        title + " · Book club · kukijar",
        description + ", one chapter at a time. Each reader posts to their own track.",
        data.url,
        { image: data.image },
    );
};

export default function Read() {
    const { read } = useLoaderData<typeof loader>();
    const [search] = useSearchParams();
    const reduced = useReducedMotion();
    const [showAllHeight, setShowAllHeight] = useState<number>();
    const chapters = read.chapter_list ?? [];
    const current = chapters.find((chapter) => chapter.n === read.current);
    const path = "/reads/" + read.slug;

    if (read.state === "host" && search.has("host")) {
        return <Host read={read} />;
    }

    const visibleCount = Math.max(8, read.current ?? 0);

    return (
        <div className="club-page grid gap-3 leading-ui desktop:gap-4">
            <Link className="club-back flex desktop:hidden" to="/reads">
                <ChevronLeft size={22} />
                Book club
            </Link>
            <header className="club-info">
                <BookCover book={read} />
                <span>Book club</span>
                {read.host && (
                    <Link
                        className="club-host my-1 inline-flex items-center gap-2.5 text-sm leading-ui text-body max-desktop:order-1 desktop:my-0 desktop:gap-1.5 desktop:text-caption"
                        prefetch="intent"
                        to={"/@" + read.host.handle}
                    >
                        <Avatar size="small" person={read.host} tint />
                        Hosted by {read.host.name}
                    </Link>
                )}
                <h1>{read.title}</h1>
                <p>{read.authors}</p>
                <p>
                    A chapter every {read.pace_days === 14 ? "2 weeks" : "week"},{" "}
                    {date(read.starts_on)} to {date(read.ends_on)}.{" "}
                    {current && <strong>Now: {current.title}.</strong>}
                </p>
                <div className="club-actions mt-1 flex flex-col items-center gap-2.5 text-caption text-secondary max-desktop:order-2 desktop:mt-4 desktop:flex-row desktop:gap-3.5">
                    {read.state === "host" && (
                        <LinkButton variant="primary" to="?host=requests">
                            Host tools
                        </LinkButton>
                    )}
                    {read.state === "none" && !read.ended && <JoinDialog read={read} />}
                    {read.state === "pending" && <strong>Your request is with the host.</strong>}
                    {read.state === "full" && <strong>This read is full.</strong>}
                    {read.ended && <strong>This read has ended.</strong>}
                    <span>
                        {read.members} reading · {read.cap} places
                    </span>
                </div>
            </header>
            {!chapters.length && <EmptyState icon={BookOpen} title="No chapters yet." />}
            {chapters.length > 0 && (
                <section className="club-chapters overflow-hidden rounded-card border border-line bg-card">
                    <h2 className="flex h-10.5 items-center justify-between gap-3.5 px-4 pt-2 font-bold desktop:h-11.5 desktop:px-6">
                        Chapters{" "}
                        <span className="text-caption font-normal text-muted">
                            {chapters.length}
                        </span>
                    </h2>
                    {chapters.slice(0, visibleCount).map((chapter) => (
                        <ChapterRow
                            key={chapter.id}
                            chapter={chapter}
                            path={path}
                            current={read.current}
                        />
                    ))}
                    {showAllHeight != null && (
                        <m.div
                            initial={reduced ? false : { height: showAllHeight, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            transition={{ duration: reduced ? 0 : 0.25 }}
                            style={{ overflow: "clip" }}
                        >
                            {chapters.slice(visibleCount).map((chapter) => (
                                <ChapterRow
                                    key={chapter.id}
                                    chapter={chapter}
                                    path={path}
                                    current={read.current}
                                />
                            ))}
                        </m.div>
                    )}
                    {chapters.length > visibleCount && showAllHeight == null && (
                        <button
                            className="w-full border-t border-line px-4 pt-5 pb-1.5 text-left text-sm leading-ui font-semibold desktop:px-6"
                            onClick={(event) => setShowAllHeight(event.currentTarget.offsetHeight)}
                        >
                            Show all {chapters.length} chapters
                        </button>
                    )}
                    <p className="px-4 py-3.5 text-caption text-muted desktop:px-6">
                        Members post to their own track. Kukis on a chapter show on its page.
                    </p>
                </section>
            )}
            {read.state === "member" && (
                <ApiButton
                    pending="Leaving…"
                    onSuccess={() =>
                        capture("read_left", {
                            club_id: read.id,
                            club_slug: read.slug,
                            removed: false,
                        })
                    }
                    action={() =>
                        client.POST("/api/v1/reads/{slug}/leave", {
                            params: { path: { slug: read.slug! } },
                        })
                    }
                >
                    Leave read
                </ApiButton>
            )}
        </div>
    );
}
