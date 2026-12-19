import type { LucideIcon } from "lucide-react";
import type { Me } from "@api/types";
import { Avatar } from "@components/ui";

export function NavIcon({
    icon: Icon,
    label,
    active,
    me,
}: {
    // No icon means the profile tab, which shows the member's avatar.
    icon: LucideIcon | null;
    label: string;
    active: boolean;
    me: Me | null;
}) {
    if (Icon) {
        return (
            <Icon
                size={26}
                strokeWidth={active && label === "Explore" ? 2.8 : 1.9}
                fill={active && label !== "Explore" ? "currentColor" : "none"}
                aria-hidden="true"
            />
        );
    }

    return (
        <span aria-hidden="true" className="nav-avatar">
            <Avatar person={me!} size="small" tint />
        </span>
    );
}
