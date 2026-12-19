import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { BookCover } from "../../../components/book-cover";
import { Avatar, LinkButton } from "../../../components/ui";
import { schedule } from "../utils/schedule";
import type { loader } from "..";

export type Read = NonNullable<Awaited<ReturnType<typeof loader>>["reads"]["soon"]>[number];

export function ReadCard({ read, group }: { read: Read; group: "soon" | "underway" }) {
    const path = "/reads/" + read.slug;
    const joined = read.state === "host" || read.state === "member";

    return (
        <article className="grid grid-cols-book items-start gap-x-3 gap-y-2.5 rounded-card border border-line bg-card px-4 py-3.5 desktop:grid-cols-read desktop:items-center desktop:gap-x-4.5 desktop:gap-y-1.25 desktop:px-5 desktop:py-4.5">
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
                    {schedule(read, group)}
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
                <span className="whitespace-pre desktop:hidden">{" this read"}</span>
                <ArrowRight className="ml-2 desktop:hidden" size={15} />
            </LinkButton>
        </article>
    );
}
