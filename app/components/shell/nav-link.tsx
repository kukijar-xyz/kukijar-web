import type { LucideIcon } from "lucide-react";
import { Link } from "react-router";
import type { Me } from "@api/types";
import { cn } from "@components/ui";
import { NavIcon } from "./nav-icon";

export type NavItem = { to: string; label: string; icon: LucideIcon | null };

export function NavLink({
    item,
    active,
    mobile,
    unread,
    me,
}: {
    item: NavItem;
    active: boolean;
    mobile: boolean;
    // True when the notifications tab must show its dot.
    unread: boolean;
    me: Me | null;
}) {
    const notifications = item.label === "Notifications";

    let ariaLabel;

    if (!item.icon) {
        ariaLabel = undefined;
    } else if (notifications && unread) {
        ariaLabel = "Notifications, new since your last visit";
    } else if (item.label === "Reads") {
        ariaLabel = "Reads (book clubs)";
    } else {
        ariaLabel = item.label;
    }

    return (
        <Link
            to={item.to}
            prefetch={item.to === "/notifications" ? "none" : "intent"}
            viewTransition
            aria-label={ariaLabel}
            aria-current={active ? "page" : undefined}
            className={cn(
                "relative flex h-12.5 items-center gap-3.5 rounded-xl px-3 text-section leading-ui text-content hover:bg-soft",
                active ? "font-bold" : "font-medium",
                mobile && "mobile-tab flex-1 justify-center px-1 text-muted active:bg-soft",
            )}
        >
            <NavIcon icon={item.icon} label={item.label} active={active} me={me} />
            {notifications && unread && (
                <span
                    className="unread-dot absolute top-3 left-7.75 size-2.25 rounded-full bg-ink ring-2 ring-page"
                    aria-hidden="true"
                />
            )}
            <span className={cn("sr-only", !mobile && "wide:not-sr-only")}>{item.label}</span>
        </Link>
    );
}
