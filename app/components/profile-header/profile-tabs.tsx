import { Lock, Plus } from "lucide-react";
import { Link } from "react-router";
import { TabLink } from "@components/ui";

export function ProfileTabs({
    tab,
    handle,
}: {
    tab: "Tracks" | "Drafts" | "Saved";
    handle?: string;
}) {
    return (
        <nav
            className="profile-tabs mb-3 flex items-end gap-6 border-b border-line desktop:mb-4.5"
            aria-label="Profile"
        >
            <TabLink aria-current={tab === "Tracks" ? "page" : undefined} to={"/@" + handle}>
                Tracks
            </TabLink>
            <TabLink aria-current={tab === "Drafts" ? "page" : undefined} to="/drafts">
                Drafts <Lock size={11} />
            </TabLink>
            <TabLink aria-current={tab === "Saved" ? "page" : undefined} to="/saved">
                Saved <Lock size={11} />
            </TabLink>
            {tab === "Tracks" && (
                <Link className="new-track" to="/tracks/new">
                    <Plus size={14} />
                    New track
                </Link>
            )}
            {tab !== "Tracks" && (
                <span className="profile-private text-caption text-muted max-desktop:mx-1 max-desktop:-mt-3 max-desktop:w-full max-desktop:border-t max-desktop:border-line max-desktop:pt-3 desktop:mb-3 desktop:ml-auto">
                    {tab === "Drafts"
                        ? "Only you can see your drafts"
                        : "Only you can see what you save"}
                </span>
            )}
        </nav>
    );
}
