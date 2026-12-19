import { Link } from "react-router";
import { capture } from "@app/analytics";
import { client } from "@api/client";
import type { Schema } from "@api/types";
import { ApiButton } from "@components/api-form";
import { date } from "@app/dates";
import { Avatar, Button, Confirm } from "@components/ui";

type Read = Schema<"ReadPage">;

export function MemberRow({
    read,
    person,
}: {
    read: Read;
    person: NonNullable<Read["people"]>[number];
}) {
    return (
        <header className="flex min-h-20 items-center gap-2.5 py-4.5 text-label font-semibold text-content not-first:border-t not-first:border-line-soft desktop:gap-3">
            <Avatar person={person} />
            <div className="member-info min-w-0 flex-1">
                <Link to={"/@" + person.handle}>{person.name}</Link>
                {person.host && (
                    <>
                        {" "}
                        (you){" "}
                        <b className="rounded-panel bg-soft px-2 py-1 text-xs leading-ui font-semibold whitespace-nowrap text-body">
                            Host
                        </b>
                    </>
                )}
                <small>
                    {person.track?.slug && person.handle && (
                        <Link
                            className="desktop:text-secondary desktop:underline"
                            to={"/@" + person.handle + "/" + person.track.slug}
                        >
                            {person.track.title}
                        </Link>
                    )}
                    {(!person.track?.slug || !person.handle) && person.track?.title}
                    {person.track?.title && " · "}
                    {person.host ? "Started the read" : "Joined " + date(person.joined_at)}
                </small>
            </div>
            {!person.host && (
                <Confirm
                    title={"Remove " + person.name + " from this read?"}
                    description={
                        <>
                            Their track “{person.track?.title}” stays theirs and becomes a normal
                            track with its own roadmap. Their kukis stay on it but leave the chapter
                            pages.{" "}
                            <small>
                                {person.name?.split(" ")[0]} gets a notification. One place opens
                                up.
                            </small>
                        </>
                    }
                    trigger={<Button>Remove</Button>}
                >
                    <ApiButton
                        variant="danger"
                        action={() =>
                            client.DELETE("/api/v1/reads/{slug}/members/{user}", {
                                params: {
                                    path: { slug: read.slug!, user: person.user_id! },
                                },
                            })
                        }
                        pending="Removing…"
                        onSuccess={() =>
                            capture("read_left", {
                                distinct_id: person.user_id,
                                club_id: read.id,
                                club_slug: read.slug,
                                removed: true,
                            })
                        }
                    >
                        Remove from read
                    </ApiButton>
                </Confirm>
            )}
        </header>
    );
}
