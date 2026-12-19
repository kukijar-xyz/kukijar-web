import type { Notice } from "@routes/notifications/utils/excerpts";
import { ActorNames } from "./actor-names";

export function NoticeSentence({ notice }: { notice: Notice }) {
    switch (notice.kind) {
        case "reaction":
            if (!notice.post_title) {
                return (
                    <>
                        <ActorNames notice={notice} /> reacted to your kuki
                    </>
                );
            }

            return (
                <>
                    <ActorNames notice={notice} /> reacted to{" "}
                    <span className="max-desktop:hidden">your kuki</span>
                    <strong className="desktop:hidden">{notice.post_title}</strong>
                </>
            );
        case "follow":
            return (
                <>
                    <ActorNames notice={notice} /> started following{" "}
                    <strong>{notice.track?.title}</strong>
                </>
            );
        case "new_track":
            return (
                <>
                    <ActorNames notice={notice} /> started{" "}
                    <span className="max-desktop:hidden">a new track: </span>
                    <strong>{notice.track?.title}</strong>
                    {notice.prompt === "open" && (
                        <>
                            <span className="max-desktop:hidden">
                                . You follow only some of their tracks, so it isn’t in your feed
                                yet.
                            </span>
                            <span className="desktop:hidden">. Add it to your feed?</span>
                        </>
                    )}
                </>
            );
        case "invite_accepted":
            return (
                <>
                    <ActorNames notice={notice} /> accepted your invite and joined kukijar
                </>
            );
        case "slop":
            if (!notice.post_title) {
                return "A reader marked your kuki as slop";
            }

            return (
                <>
                    A reader marked <span className="max-desktop:hidden">your kuki </span>
                    <strong>“{notice.post_title}”</strong> as slop
                </>
            );
        case "folded":
            return (
                <>
                    Readers folded{" "}
                    {notice.post_title ? <strong>“{notice.post_title}”</strong> : "your kuki"}
                </>
            );
        case "probation_ended":
            return (
                <>
                    <strong>Your probation is over.</strong> Your kukis now show on Explore
                    <span className="max-desktop:hidden">
                        {" "}
                        and topic pages, and you have invites to give
                    </span>
                    .
                </>
            );
        case "posting_open":
            return "You can post on kukijar";
        case "club_request":
            return (
                <>
                    <ActorNames notice={notice} /> asked to join {notice.read?.title}
                </>
            );
        case "club_approved":
            return "You joined " + notice.read?.title;
        case "club_removed":
            return "You left " + notice.read?.title;
        case "chapter_open":
            return "A new chapter is open in " + notice.read?.title;
        default:
            return "Your account has an update";
    }
}
