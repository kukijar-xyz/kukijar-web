import type { ReactNode } from "react";
import type { Schema } from "@api/types";
import { WritingTips } from "@components/writing-tips";
import { FollowedTracks } from "./followed-tracks";
import { GuestRail } from "./guest-rail";
import { RoadmapTips } from "./roadmap-tips";

export function RailContent({
    planning,
    writing,
    aside,
    signedIn,
    following,
    topics,
}: {
    // True in the roadmap editor.
    planning: boolean;
    // True in the composer and the kuki editor.
    writing: boolean;
    // A page's own sidebar, for example the reader rail of a kuki.
    aside?: ReactNode;
    signedIn: boolean;
    following: Schema<"FollowedTrack">[];
    topics: Schema<"Topic">[];
}) {
    if (planning) {
        return <RoadmapTips />;
    }

    if (writing) {
        return <WritingTips />;
    }

    if (aside) {
        return aside;
    }

    if (signedIn) {
        return <FollowedTracks tracks={following} />;
    }

    return <GuestRail topics={topics} />;
}
