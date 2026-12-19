import { Layers } from "lucide-react";
import type { Schema } from "../../../api/types";
import { TrackCard } from "../../../components/track-card";
import { EmptyState, TextLink } from "../../../components/ui";

export function FollowedTracks({ tracks }: { tracks?: Schema<"FollowedTrack">[] }) {
    if (tracks?.length) {
        return (
            <div className="explore-list grid grid-cols-1 gap-3 desktop:gap-4">
                {tracks.map((track) => (
                    <TrackCard key={track.id} track={{ ...track, following: true }} showStatus />
                ))}
            </div>
        );
    }

    return (
        <EmptyState icon={Layers} title="You aren’t following any tracks yet.">
            <TextLink to="/explore">Explore</TextLink>
        </EmptyState>
    );
}
