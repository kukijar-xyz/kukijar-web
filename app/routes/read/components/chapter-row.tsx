import { Link } from "react-router";
import { date } from "../../../dates";
import type { loader } from "..";

type Read = Awaited<ReturnType<typeof loader>>["read"];

export function ChapterRow({
    chapter,
    path,
    current,
}: {
    chapter: NonNullable<Read["chapter_list"]>[number];
    // The read's page, for example /reads/the-art-of-doing-science.
    path: string;
    // The number of the chapter that is open this week.
    current?: number;
}) {
    return (
        <Link
            className="flex min-h-18.25 items-center justify-between gap-2.5 border-t border-line-soft px-4 py-3 text-label hover:bg-subtle hover:font-semibold desktop:min-h-17.25 desktop:gap-3.5 desktop:px-6"
            prefetch="intent"
            to={path + "/" + chapter.n}
            aria-current={chapter.n === current ? "step" : undefined}
        >
            <span className="w-5.5 text-caption font-normal text-muted">{chapter.n}</span>
            <div className="grid flex-1 items-center justify-between gap-1.5 wrap-anywhere desktop:flex">
                {chapter.title}
                {chapter.n === current && (
                    <b className="flex-none rounded-full text-xs leading-ui font-semibold desktop:border desktop:px-2.25 desktop:py-1">
                        This week
                    </b>
                )}
            </div>
            {chapter.open && chapter.kukis != null && chapter.kukis > 0 && (
                <strong className="flex-none rounded-full border px-2.25 py-1 text-xs leading-ui font-semibold">
                    🍪 {chapter.kukis}
                    <span className="max-desktop:hidden">
                        {" "}
                        {chapter.kukis === 1 ? "kuki" : "kukis"}
                    </span>
                </strong>
            )}
            {!chapter.open && (
                <small className="text-xs leading-ui font-normal text-muted desktop:text-caption">
                    Opens {date(chapter.opens_on)}
                </small>
            )}
        </Link>
    );
}
