import { Check, ChevronLeft, LockKeyhole } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router";
import type { Schema } from "@api/types";
import { BookCover } from "@components/book-cover";
import { date } from "@app/dates";
import { EndRead } from "./end-read";
import { HostTabs } from "./host-tabs";
import { Members } from "./members";
import { Requests } from "./requests";

export function Host({ read, children }: { read: Schema<"ReadPage">; children?: ReactNode }) {
    const [search] = useSearchParams();

    let tab: "chapters" | "members" | "requests";

    if (children) {
        tab = "chapters";
    } else if (search.get("host") === "members") {
        tab = "members";
    } else {
        tab = "requests";
    }

    const path = "/reads/" + read.slug;
    const count = read.requests?.length ?? 0;
    const current = read.chapter_list?.find((chapter) => chapter.n === read.current);
    const full = read.members === read.cap;

    return (
        <div className="club-page host-page grid gap-3 text-sm leading-normal text-body desktop:gap-4">
            <Link className="club-back flex desktop:hidden" to={path}>
                <ChevronLeft size={22} />
                Host tools{" "}
                <small>
                    <LockKeyhole size={12} />
                    Only you
                </small>
            </Link>
            <header className="club-info">
                <BookCover book={read} />
                <span className="max-desktop:hidden">Book club · You host</span>
                <h1>{read.title}</h1>
                <div>
                    <span>
                        A chapter every {read.pace_days === 14 ? "2 weeks" : "week"},{" "}
                        {date(read.starts_on)} to {date(read.ends_on)}.{" "}
                    </span>
                    {current && (
                        <strong>
                            Now: {current.title}
                            <span>.</span>
                        </strong>
                    )}
                </div>
                <nav
                    aria-label="Book club"
                    className="mt-2.5 mb-3 hidden items-center gap-3.5 font-semibold text-ink desktop:flex"
                >
                    {read.track?.slug && read.host && (
                        <Link
                            className="flex items-center gap-1.5 rounded-input border px-3.5 py-1.75"
                            to={"/@" + read.host.handle + "/" + read.track.slug}
                        >
                            <Check size={14} />
                            Hosting · your track
                        </Link>
                    )}
                    <Link className="text-content underline" to={path}>
                        See the club page
                    </Link>
                </nav>
                <small>
                    {read.members} reading · {read.cap} places{full && " · full"}
                </small>
            </header>
            <section className="host-tools min-w-0 desktop:rounded-card desktop:border desktop:border-line desktop:bg-card">
                <h2 className="max-desktop:sr-only items-center justify-between gap-2.5 px-6 pt-4 text-lg leading-normal font-bold text-content desktop:flex">
                    Host tools{" "}
                    <small>
                        <LockKeyhole size={12} />
                        Only you see this
                    </small>
                </h2>
                <HostTabs path={path} tab={tab} count={count} />
                {children ??
                    (tab === "members" ? <Members read={read} /> : <Requests read={read} />)}
            </section>
            {!read.ended && <EndRead read={read} count={count} />}
        </div>
    );
}
