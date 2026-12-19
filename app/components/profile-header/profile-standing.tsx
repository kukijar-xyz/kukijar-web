import { CheckCircle2, CircleHelp, Lock, Pencil } from "lucide-react";
import { Link } from "react-router";
import type { Schema } from "../../api/types";
import { InvitesLink } from "./invites-link";
import { Probation } from "./probation";

// Rebuilding, the lowest trust level, shows 🌧️.
const trustIcons: Record<string, string> = { Steady: "🌤️", Trusted: "☀️" };

export function ProfileStanding({ standing }: { standing: Schema<"Standing"> }) {
    return (
        <section
            className="profile-standing mb-3 grid grid-cols-2 flex-wrap items-center gap-1.5 rounded-tile border border-line bg-card px-3.5 py-2 text-caption font-semibold desktop:mb-7 desktop:flex desktop:px-3 desktop:py-1.5 desktop:text-xs desktop:leading-ui"
            aria-label="Your standing"
        >
            <strong>
                <Lock size={12} />
                <span>Your standing</span>
                <span>Only you</span>
            </strong>
            {standing.probation ? (
                <Probation progress={standing.probation} />
            ) : (
                <span className="member">
                    <CheckCircle2 size={14} />
                    Full member
                </span>
            )}
            <span>
                <span className="not-dark:text-label" aria-hidden="true">
                    {trustIcons[standing.trust ?? ""] ?? "🌧️"}
                </span>
                {standing.trust}
            </span>
            <span>
                <Pencil size={12} />
                {standing.posts_left}/{standing.posts_limit}{" "}
                <span className="font-medium text-secondary">today</span>
            </span>
            <InvitesLink locked={!!standing.probation} left={standing.invites_left} />
            <Link to="/rules" aria-label="How standing works">
                <CircleHelp size={15} />
            </Link>
        </section>
    );
}
