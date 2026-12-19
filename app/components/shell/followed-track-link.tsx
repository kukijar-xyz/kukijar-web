import { Link } from "react-router";
import type { Schema } from "@api/types";
import { Avatar } from "@components/ui";

export function FollowedTrackLink({ track }: { track: Schema<"FollowedTrack"> }) {
    return (
        <Link
            prefetch="intent"
            to={`/@${track.owner?.handle}/${track.slug}`}
            className="flex items-center gap-3 rounded-xl px-2.5 py-2 leading-ui hover:bg-soft"
        >
            <Avatar person={track.owner} size="tile" tint />
            <span>
                <strong className="block text-label font-semibold">{track.title}</strong>
                <span className="block text-caption text-muted">
                    {track.owner?.name} · {track.status}
                </span>
            </span>
        </Link>
    );
}
