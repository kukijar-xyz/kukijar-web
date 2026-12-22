import { Bell, Check, CheckCircle2, Minus, Plus, Trash2 } from "lucide-react";
import { BookCover } from "@components/book-cover";
import { Avatar } from "@components/ui";
import type { Notice } from "@routes/notifications/utils/excerpts";

const badge =
    "absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full ring-2 ring-card";

export function NoticeActors({ notice }: { notice: Notice }) {
    if (notice.kind === "club_request") {
        return (
            <>
                {notice.actors?.[0] && <Avatar person={notice.actors[0]} tint size="small" />}
                <b className={badge + " bg-ink text-on-ink"}>
                    <Plus size={11} strokeWidth={2.6} />
                </b>
            </>
        );
    }

    if (notice.read) {
        return (
            <>
                <BookCover book={notice.read} />
                {notice.kind === "club_approved" && (
                    <b className={badge + " bg-success-fill text-white"}>
                        <Check size={11} strokeWidth={3} />
                    </b>
                )}
                {notice.kind === "club_removed" && (
                    <b className={badge + " bg-secondary text-white"}>
                        <Minus size={11} strokeWidth={3} />
                    </b>
                )}
            </>
        );
    }

    if (notice.actors?.length) {
        return notice.actors
            .slice(0, 2)
            .map((actor) => <Avatar key={actor.handle} person={actor} tint size="small" />);
    }

    if (notice.kind === "slop") {
        return <Trash2 size={18} />;
    }

    if (notice.kind === "probation_ended") {
        return <CheckCircle2 size={18} />;
    }

    return <Bell size={18} />;
}
