import { LockKeyhole, SquarePen } from "lucide-react";
import { Link } from "react-router";

export function TrackControls({
    trackId,
    club,
}: {
    trackId?: string;
    // True when a book club sets the track, so its owner can't edit it.
    club: boolean;
}) {
    if (club) {
        return (
            <span className="club-managed">
                <LockKeyhole size={13} />
                <span>Set by the club</span>
            </span>
        );
    }

    return (
        <Link to={"/tracks/" + trackId + "/edit"}>
            <SquarePen size={15} />
            Edit<span> track</span>
        </Link>
    );
}
