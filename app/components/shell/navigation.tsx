import { Bell, BookOpen, Bookmark, Home, Search } from "lucide-react";
import { useLocation, useMatch, useNavigation } from "react-router";
import { useAppContext } from "../../context";
import { NavLink, type NavItem } from "./nav-link";

const mobileBar =
    "fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-subtle px-2 pt-1 pb-[max(--spacing(1),env(safe-area-inset-bottom))] desktop:hidden";

export function Navigation({ mobile = false }: { mobile?: boolean }) {
    const { viewer: me } = useAppContext();
    const location = useLocation();
    // Mark the tapped tab at once, so a slow page load still shows the tap.
    const { pathname } = useNavigation().location ?? location;
    const editing = useMatch("/p/:id/edit");
    const profile = useMatch("/:handle");
    const track = useMatch("/:handle/:track/*");
    const visiting = (profile || track)?.params.handle;
    const otherMember = visiting?.startsWith("@") && visiting !== "@" + me?.handle;
    const unread = !!me?.unread && pathname !== "/notifications";

    const nav: NavItem[] = [
        { to: "/", label: "Feed", icon: Home },
        { to: "/explore", label: "Explore", icon: Search },
        { to: "/notifications", label: "Notifications", icon: Bell },
        { to: "/reads", label: "Reads", icon: BookOpen },
        { to: "/saved", label: "Saved", icon: Bookmark },
        { to: "/@" + me?.handle, label: "Profile", icon: null },
    ];

    const active = (to: string) =>
        pathname === to ||
        (to === "/" &&
            ((pathname.startsWith("/p/") && !editing) || (otherMember && track !== null))) ||
        (to === "/reads" && pathname.startsWith("/reads/")) ||
        (to === "/explore" && (pathname.startsWith("/t/") || (otherMember && profile !== null))) ||
        (to === "/@" + me?.handle &&
            (pathname.startsWith(to + "/") ||
                pathname.startsWith("/tracks/") ||
                ["/drafts", "/saved", "/settings/profile", "/invites"].includes(pathname)));

    // The bottom bar on phones. Guests get the side navigation only.
    const bar = mobile && !!me;

    let items;

    if (bar) {
        items = [nav[0], nav[1], nav[3], nav[2], nav[5]];
    } else if (me) {
        items = nav;
    } else {
        items = nav.filter((item) => item.to === "/explore");
    }

    return (
        <nav
            aria-label={bar ? "Mobile navigation" : "Main"}
            className={bar ? mobileBar : "flex flex-col gap-0.5"}
        >
            {items.map((item) => (
                <NavLink
                    key={item.to}
                    item={item}
                    active={!!active(item.to)}
                    mobile={mobile}
                    unread={unread}
                    me={me}
                />
            ))}
        </nav>
    );
}
