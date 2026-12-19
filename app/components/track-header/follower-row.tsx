import { Link } from "react-router";
import type { Schema } from "@api/types";
import { Avatar } from "@components/ui";

type Follower = Schema<"Person"> & {
    all_tracks?: boolean;
    followed_at?: string;
};

export function FollowerRow({ person, onSelect }: { person: Follower; onSelect: () => void }) {
    return (
        <Link
            className="group flex min-h-15 items-center gap-2.5 text-label desktop:min-h-16 desktop:gap-3"
            to={"/@" + person.handle}
            onClick={onSelect}
        >
            <Avatar person={person} tint />
            <div>
                <strong className="font-semibold group-hover:underline">{person.name}</strong>{" "}
                <span className="text-secondary">@{person.handle}</span>
                <small className="mt-0.5 block text-[12px] text-secondary desktop:text-caption">
                    <span>Follows </span>
                    {person.all_tracks ? "All your tracks" : "Only this track"}
                    {person.followed_at && (
                        <>
                            {" "}
                            · <span>since </span>
                            {new Date(person.followed_at).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                            })}
                        </>
                    )}
                </small>
            </div>
        </Link>
    );
}
