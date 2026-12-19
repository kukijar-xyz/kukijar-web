import * as m from "motion/react-m";
import { Smile } from "lucide-react";

export function ReactionIcon({
    reaction,
    animate,
}: {
    reaction?: { id: string; emoji: string };
    // True when the reader just picked this reaction.
    animate: boolean;
}) {
    if (reaction) {
        return (
            <m.span
                key={reaction.id}
                className="reaction-emoji"
                aria-hidden="true"
                initial={animate ? { scale: 0.45, rotate: -16 } : false}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 510, damping: 14 }}
            >
                {reaction.emoji}
            </m.span>
        );
    }

    return (
        <span key="react" className="reaction-empty">
            <Smile size={16} />
            React
        </span>
    );
}
