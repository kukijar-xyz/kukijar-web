import { CircleAlert } from "lucide-react";
import { Link } from "react-router";
import { date } from "@app/dates";
import { LinkButton } from "@components/ui";
import type { Notice } from "@routes/notifications/utils/excerpts";
import { noticePath } from "@routes/notifications/utils/notice-path";

const textLink =
    "notice-action -ml-2.5 inline-flex h-11 items-center self-start rounded-button px-2.5 text-caption font-semibold text-body no-underline hover:bg-soft max-desktop:-mt-1.5 max-desktop:-mb-2.5 desktop:-mb-1 desktop:h-8";

const action = "notice-action h-11 min-h-0 text-caption leading-ui desktop:h-9";

export function ClubDetails({ notice }: { notice: Notice }) {
    const path = noticePath(notice);

    switch (notice.kind) {
        case "club_request":
            return (
                <>
                    {notice.read?.full && (
                        <p className="flex items-center gap-1.5 text-caption leading-help text-secondary">
                            <CircleAlert className="flex-none" size={14} />
                            The read is full. New people can join when a place opens.
                        </p>
                    )}
                    <Link className={textLink} to={path}>
                        {notice.read?.full ? "See requests" : "Review requests"}
                    </Link>
                </>
            );
        case "chapter_open":
            return (
                <>
                    <p className="text-caption text-secondary">
                        Read it this week, then post what you learned.
                    </p>
                    <div className="flex gap-2">
                        {notice.track?.id && (
                            <LinkButton
                                variant="primary"
                                className={action + " px-3.5"}
                                to={"/write?" + new URLSearchParams({ track: notice.track.id })}
                            >
                                Post a kuki
                            </LinkButton>
                        )}
                        <LinkButton className={action + " px-3 text-body"} to={path}>
                            Open chapter
                        </LinkButton>
                    </div>
                </>
            );
        case "club_approved":
            return (
                <>
                    <p className="text-caption leading-copy text-secondary">
                        {starts(notice.read?.starts_on)}Until the read ends, you post to the club
                        track.
                    </p>
                    <Link className={textLink} to={path}>
                        Open book club
                    </Link>
                </>
            );
        case "club_removed":
            return (
                <>
                    <p className="text-caption leading-copy text-secondary">
                        The host removed you. Your kukis stay on your track, but they left the
                        chapter pages. Your track is a normal track again.
                    </p>
                    <Link
                        className={textLink}
                        to={
                            notice.track?.handle
                                ? `/@${notice.track.handle}/${notice.track.slug}`
                                : path
                        }
                    >
                        See your track
                    </Link>
                </>
            );
        default:
            return null;
    }
}

// Only a read that hasn't started yet says when it starts.
function starts(day?: string) {
    if (!day || Date.parse(day) <= Date.now()) {
        return "";
    }

    return "Chapter 1 opens " + date(day, "EEE d MMM") + ". ";
}
