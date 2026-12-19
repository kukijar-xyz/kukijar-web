import { Pencil } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Schema } from "@api/types";
import { useAppContext } from "@app/context";
import { Avatar } from "@components/ui";
import { ProfileStanding } from "./profile-standing";
import { ProfileTabs } from "./profile-tabs";

export function ProfileHeader({
    profile,
    tab,
    children,
}: {
    profile: Schema<"Profile">;
    tab?: "Tracks" | "Drafts" | "Saved";
    children?: ReactNode;
}) {
    const { viewer } = useAppContext();
    const standing = tab && viewer?.standing;

    return (
        <>
            <header className="profile-head grid grid-cols-reads-header items-center gap-2.5 max-desktop:-mx-3 max-desktop:-mt-3 max-desktop:mb-3 max-desktop:bg-subtle max-desktop:px-4 max-desktop:pt-5 max-desktop:pb-3.5 desktop:mb-7 desktop:gap-x-3 desktop:gap-y-2">
                <Avatar person={profile} size="profile" />
                <div className="profile-name flex flex-wrap items-baseline gap-2 text-secondary max-desktop:col-span-full max-desktop:text-sm max-desktop:leading-ui desktop:gap-2.5">
                    <h1 className="text-2xl leading-[1.2] font-bold tracking-tight wrap-anywhere text-content desktop:text-[34px]">
                        {profile.name}
                    </h1>
                    <span>@{profile.handle}</span>
                </div>
                <div className="profile-action max-desktop:col-start-2 max-desktop:row-start-1 max-desktop:self-end">
                    {tab ? (
                        <Link to="/settings/profile">
                            <Pencil size={12} />
                            Edit profile
                        </Link>
                    ) : (
                        children
                    )}
                </div>
                {profile.bio && (
                    <p className="col-span-full max-w-135 text-label leading-normal wrap-anywhere desktop:text-base desktop:leading-[1.55]">
                        {profile.bio}
                    </p>
                )}
                <div className="profile-details col-span-full flex gap-4 text-caption text-secondary desktop:text-sm desktop:leading-ui">
                    {profile.invited_by && (
                        <span>
                            Invited by{" "}
                            <Link to={"/@" + profile.invited_by.handle}>
                                {profile.invited_by.name}
                            </Link>
                        </span>
                    )}
                    {profile.tracks && (
                        <span>
                            {profile.tracks.length}{" "}
                            {profile.tracks.length === 1 ? "track" : "tracks"}
                            {profile.first_post_at &&
                                " · posting since " +
                                    new Date(profile.first_post_at).toLocaleDateString("en", {
                                        month: "short",
                                        timeZone: "UTC",
                                    })}
                        </span>
                    )}
                </div>
            </header>
            {standing && <ProfileStanding standing={standing} />}
            {tab && <ProfileTabs tab={tab} handle={profile.handle} />}
        </>
    );
}
