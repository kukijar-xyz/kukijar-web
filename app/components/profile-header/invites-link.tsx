import { ChevronRight, Lock, UserPlus } from "lucide-react";
import { Link } from "react-router";

export function InvitesLink({
    locked,
    left,
}: {
    // True on probation, when invites are not open yet.
    locked: boolean;
    left?: number;
}) {
    if (locked) {
        return (
            <span className="locked-invites">
                <Lock size={12} />
                Invites
            </span>
        );
    }

    return (
        <Link to="/invites">
            <UserPlus size={13} />
            {left} invites
            <ChevronRight size={12} />
        </Link>
    );
}
