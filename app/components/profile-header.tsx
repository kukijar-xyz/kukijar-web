import {
  CheckCircle2,
  ChevronRight,
  CircleHelp,
  Lock,
  Pencil,
  Plus,
  UserPlus,
} from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Schema } from "../api/types";
import { useAppContext } from "../context";
import { Avatar } from "./ui";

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
      <header className="profile-head">
        <Avatar person={profile} size="profile" />
        <div className="profile-name">
          <h1>{profile.name}</h1>
          <span>@{profile.handle}</span>
        </div>
        <div className="profile-action">
          {tab ? (
            <Link to="/settings/profile">
              <Pencil size={12} />
              Edit profile
            </Link>
          ) : (
            children
          )}
        </div>
        {profile.bio && <p>{profile.bio}</p>}
        <div className="profile-details">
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
            </span>
          )}
        </div>
      </header>
      {standing && (
        <section className="profile-standing" aria-label="Your standing">
          <strong>
            <Lock size={12} />
            <span>Your standing</span>
            <span>Only you</span>
          </strong>
          <span className={standing.probation ? "probation" : "member"}>
            <CheckCircle2 size={14} />
            {standing.probation ? "Probation" : "Full member"}
          </span>
          <span>
            {standing.trust === "Steady"
              ? "🌤️"
              : standing.trust === "Trusted"
                ? "☀️"
                : "🌱"}{" "}
            {standing.trust}
          </span>
          <span>
            <Pencil size={12} />
            {standing.posts_left}/{standing.posts_limit} today
          </span>
          <Link to="/invites">
            <UserPlus size={13} />
            {standing.invites_left} invites
            <ChevronRight size={12} />
          </Link>
          <Link to="/rules" aria-label="How standing works">
            <CircleHelp size={15} />
          </Link>
        </section>
      )}
      {tab && (
        <nav className="profile-tabs" aria-label="Profile">
          <Link
            aria-current={tab === "Tracks" ? "page" : undefined}
            to={"/@" + profile.handle}
          >
            Tracks
          </Link>
          <Link
            aria-current={tab === "Drafts" ? "page" : undefined}
            to="/drafts"
          >
            Drafts <Lock size={11} />
          </Link>
          <Link aria-current={tab === "Saved" ? "page" : undefined} to="/saved">
            Saved <Lock size={11} />
          </Link>
          {tab === "Tracks" && (
            <Link className="new-track" to="/tracks/new">
              <Plus size={14} />
              New track
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
