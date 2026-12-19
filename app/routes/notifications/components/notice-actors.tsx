import { Bell, CheckCircle2, Trash2 } from "lucide-react";
import { Avatar } from "@components/ui";
import type { Notice } from "@routes/notifications/utils/excerpts";

export function NoticeActors({ notice }: { notice: Notice }) {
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
