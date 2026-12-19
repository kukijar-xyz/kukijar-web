import { metadata } from "../../meta";
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { date } from "../../dates";
import { Pagination } from "../../components/pagination";
import { PostCard } from "../../components/post-card";
import { LinkButton } from "../../components/ui";
import { page } from "../../api/forms.server";
import { appOrigin, api, result } from "../../api/http.server";
import { ChapterNote } from "./components/chapter-note";

export const loader = ({ request, params, url }: LoaderFunctionArgs) =>
    page(async () => ({
        url: appOrigin(request) + url.pathname,
        ...(await result(
            api(request).GET("/api/v1/reads/{slug}/chapters/{n}", {
                params: {
                    path: { slug: params.slug!, n: Number(params.n) },
                    query: {
                        cursor: url.searchParams.get("cursor") || undefined,
                    },
                },
            }),
        )),
    }));

export const meta = ({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) => {
    if (!data?.chapter || !data.read) {
        return metadata("Book club chapter · kukijar");
    }

    const { title, n: number } = data.chapter;

    return metadata(
        `${title} · Chapter ${number} of ${data.read.title} · kukijar`,
        `Kukis on chapter ${number}, ${title}, from the book club reading ${data.read.title}.`,
        data.url,
    );
};

export default function Chapter() {
    const {
        read,
        chapter,
        step_id,
        items,
        prev_chapter: previous,
        next_chapter: next,
        next: cursor,
    } = useLoaderData<typeof loader>();

    const path = "/reads/" + read?.slug;
    const upcoming = !chapter?.open;
    const current = chapter?.n === read?.current;
    const start = date(chapter?.opens_on);

    let end;

    if (next?.opens_on) {
        end = Date.parse(next.opens_on) - 86400000;
    } else {
        end = Date.parse(read?.ends_on ?? "");
    }

    const total = chapter?.kukis ?? items?.length ?? 0;
    const readers = chapter?.readers ?? new Set(items?.map((post) => post.author?.handle)).size;
    const range = start + (end ? " to " + date(new Date(end).toISOString()) : "");

    return (
        <div className="chapter-page grid gap-3 leading-ui desktop:gap-4">
            <Link prefetch="intent" to={path} className="club-back flex">
                <ChevronLeft size={18} />
                {read?.title}
            </Link>
            <header className="relative rounded-card border border-line bg-card p-4 max-desktop:flex max-desktop:flex-col max-desktop:gap-1.5 desktop:px-6 desktop:py-5.5">
                <div className="text-caption leading-4.5 text-muted desktop:leading-7">
                    Chapter {chapter?.n} of {read?.chapters}
                    {current && !upcoming && <strong> · This week</strong>}
                    {upcoming && <strong> · Up next</strong>}
                    <span className="max-desktop:hidden">, {range}</span>
                </div>
                <h1>{chapter?.title}</h1>
                <p className="text-sm leading-ui text-secondary desktop:text-label">
                    <span className="desktop:hidden">
                        {range}
                        {!upcoming && " · "}
                    </span>
                    {!upcoming && (
                        <>
                            {total} {total === 1 ? "kuki" : "kukis"} from {readers}{" "}
                            {readers === 1 ? "member" : "members"}
                        </>
                    )}
                </p>
                {step_id && read?.track?.id && !upcoming && (
                    <LinkButton
                        className="mt-2 desktop:mt-4"
                        variant="primary"
                        to={
                            "/write?" + new URLSearchParams({ track: read.track.id, step: step_id })
                        }
                    >
                        <Plus size={16} />
                        Post a kuki to this chapter
                    </LinkButton>
                )}
                <nav className="mt-2 flex items-center justify-end gap-6 text-sm leading-7 text-body desktop:absolute desktop:top-5.5 desktop:right-6 desktop:mt-0 desktop:text-caption">
                    {previous && (
                        <Link
                            className="flex items-center gap-1"
                            prefetch="intent"
                            to={path + "/" + previous.n}
                        >
                            <ChevronLeft size={15} />
                            Chapter {previous.n}
                        </Link>
                    )}
                    {next && (
                        <Link
                            className="flex items-center gap-1"
                            prefetch="intent"
                            to={path + "/" + next.n}
                        >
                            Chapter {next.n}
                            <ChevronRight size={15} />
                        </Link>
                    )}
                </nav>
            </header>
            {items?.map((post) => (
                <PostCard key={post.id} post={post} />
            ))}
            <ChapterNote
                empty={!items?.length}
                title={chapter?.title}
                upcoming={upcoming}
                start={start}
            />
            <Pagination next={cursor} />
        </div>
    );
}
