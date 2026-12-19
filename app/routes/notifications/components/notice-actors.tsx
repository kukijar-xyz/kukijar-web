import { Bell, CheckCircle2, Trash2 } from "lucide-react";
import { Avatar } from "../../../components/ui";
import type { Notice } from "../utils/excerpts";

export function NoticeActors({ notice: x }: { notice: Notice }) {
  if (x.actors?.length) {
    return x.actors
      .slice(0, 2)
      .map((actor) => (
        <Avatar key={actor.handle} person={actor} tint size="small" />
      ));
  }

  if (x.kind === "slop") {
    return <Trash2 size={18} />;
  }

  if (x.kind === "probation_ended") {
    return <CheckCircle2 size={18} />;
  }

  return <Bell size={18} />;
}
