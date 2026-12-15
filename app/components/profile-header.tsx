import { Popover } from "radix-ui";
import {
  Clock,
  Check,
  Circle,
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
  profile: Schema<"Profile"> & { first_post_at?: string };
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
      {standing && (
        <section className="profile-standing" aria-label="Your standing">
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
            <span className="trust-icon" aria-hidden="true">
              {standing.trust === "Steady"
                ? "🌤️"
                : standing.trust === "Trusted"
                  ? "☀️"
                  : "🌧️"}
            </span>
            {standing.trust}
          </span>
          <span>
            <Pencil size={12} />
            {standing.posts_left}/{standing.posts_limit}{" "}
            <span className="standing-period">today</span>
          </span>
          {standing.probation ? (
            <span>
              <Lock size={12} />
              Invites
            </span>
          ) : (
            <Link to="/invites">
              <UserPlus size={13} />
              {standing.invites_left} invites
              <ChevronRight size={12} />
            </Link>
          )}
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
          {tab !== "Tracks" && (
            <span className="profile-private">
              {tab === "Drafts"
                ? "Only you can see your drafts"
                : "Only you can see what you save"}
            </span>
          )}
        </nav>
      )}
    </>
  );
}
function Probation({
  progress,
}: {
  progress: NonNullable<Schema<"Standing">["probation"]>;
}) {
  const { people = 0, posts = 0, folded, days_left: days = 0 } = progress;
  const goals = [
    {
      met: people >= 3,
      label:
        people +
        " " +
        (people === 1 ? "member" : "members") +
        " valued your kukis",
    },
    {
      met: posts >= 2,
      label: "Across " + posts + " " + (posts === 1 ? "kuki" : "kukis"),
    },
    { met: !folded, label: folded ? "A kuki is folded" : "Nothing folded" },
    {
      met: !days,
      label: days
        ? days + " more " + (days === 1 ? "day" : "days")
        : "A week since your first kuki",
    },
  ];
  return (
    <Popover.Root>
      <Popover.Trigger className="probation">
        <Clock size={13} /> Probation{" "}
        <span aria-hidden="true">
          {goals.map((goal) => (
            <i key={goal.label} data-met={goal.met} />
          ))}
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="probation-progress"
          sideOffset={9}
          collisionPadding={12}
          aria-label="Probation progress"
        >
          <strong>On probation</strong>
          <p>Your kukis reach only your followers for now.</p>
          <ul>
            {goals.map((goal) => (
              <li key={goal.label}>
                {goal.met ? (
                  <Check size={13} aria-label="Complete" />
                ) : (
                  <Circle size={11} aria-label="Pending" />
                )}
                {goal.label}
              </li>
            ))}
          </ul>
          <footer>An invite from a full member ends it now.</footer>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
