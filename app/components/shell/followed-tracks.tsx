import { SlidersHorizontal } from "lucide-react";
import type { Schema } from "@api/types";
import { Heading, Stack, TextLink } from "@components/ui";
import { FollowedTrackLink } from "./followed-track-link";

export function FollowedTracks({ tracks }: { tracks: Schema<"FollowedTrack">[] }) {
    return (
        <Stack className="gap-0.5">
            <Heading level={2} className="rail-label">
                Tracks you follow
            </Heading>
            {tracks.map((track) => (
                <FollowedTrackLink key={track.id} track={track} />
            ))}
            <TextLink
                to="/following"
                className="flex items-center gap-3 rounded-xl px-2.5 py-2 text-label leading-ui font-medium text-secondary no-underline hover:bg-soft"
            >
                <span className="flex size-7.5 flex-none items-center justify-center rounded-lg bg-soft text-body">
                    <SlidersHorizontal size={16} />
                </span>
                Manage what you follow
            </TextLink>
        </Stack>
    );
}
