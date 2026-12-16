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
import { TabLink, Avatar } from "./ui";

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

  function renderProfileAction() {
    if (tab) {
      return (
        <Link to="/settings/profile">
          <Pencil size={12} />
          Edit profile
        </Link>
      );
    }

    return children;
  }

  function renderEmptyMessage() {
    if (tab === "Drafts") {
      return "Only you can see your drafts";
    }

    return "Only you can see what you save";
  }

  return (
    <>
      <header className="profile-head">
        <Avatar person={profile} size="profile" />
        <div className="profile-name">
          <h1>{profile.name}</h1>
          <span>@{profile.handle}</span>
        </div>
        <div className="profile-action">{renderProfileAction()}</div>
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
      {standing && <ProfileStanding standing={standing} />}
      {tab && (
        <nav className="profile-tabs" aria-label="Profile">
          <TabLink
            aria-current={tab === "Tracks" ? "page" : undefined}
            to={"/@" + profile.handle}
          >
            Tracks
          </TabLink>
          <TabLink
            aria-current={tab === "Drafts" ? "page" : undefined}
            to="/drafts"
          >
            Drafts <Lock size={11} />
          </TabLink>
          <TabLink
            aria-current={tab === "Saved" ? "page" : undefined}
            to="/saved"
          >
            Saved <Lock size={11} />
          </TabLink>
          {tab === "Tracks" && (
            <Link className="new-track" to="/tracks/new">
              <Plus size={14} />
              New track
            </Link>
          )}
          {tab !== "Tracks" && (
            <span className="profile-private">{renderEmptyMessage()}</span>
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
  let timeLabel = "A week since your first kuki";
  if (days === 1) {
    timeLabel = "1 more day";
  } else if (days) {
    timeLabel = days + " more days";
  }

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
      label: timeLabel,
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
          align="start"
          sideOffset={9}
          collisionPadding={12}
          aria-label="Probation progress"
        >
          <strong>On probation</strong>
          <p>Your kukis reach only your followers for now.</p>
          <ul>
            {goals.map((goal) => {
              function renderGoalIcon() {
                if (goal.met) {
                  return <Check size={13} aria-label="Complete" />;
                }

                return <Circle size={11} aria-label="Pending" />;
              }

              return (
                <li key={goal.label}>
                  {renderGoalIcon()}
                  {goal.label}
                </li>
              );
            })}
          </ul>
          <footer>An invite from a full member ends it now.</footer>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function ProfileStanding({ standing }: { standing: Schema<"Standing"> }) {
  function renderStanding() {
    if (standing.probation) {
      return <Probation progress={standing.probation} />;
    }

    return (
      <span className="member">
        <CheckCircle2 size={14} />
        Full member
      </span>
    );
  }

  function renderTrustIcon() {
    if (standing.trust === "Steady") {
      return "🌤️";
    }

    if (standing.trust === "Trusted") {
      return "☀️";
    }

    return "🌧️";
  }

  function renderInvites() {
    if (standing.probation) {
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
        {standing.invites_left} invites
        <ChevronRight size={12} />
      </Link>
    );
  }

  return (
    <section className="profile-standing" aria-label="Your standing">
      <strong>
        <Lock size={12} />
        <span>Your standing</span>
        <span>Only you</span>
      </strong>
      {renderStanding()}
      <span>
        <span className="not-dark:text-label" aria-hidden="true">
          {renderTrustIcon()}
        </span>
        {standing.trust}
      </span>
      <span>
        <Pencil size={12} />
        {standing.posts_left}/{standing.posts_limit}{" "}
        <span className="standing-period">today</span>
      </span>
      {renderInvites()}
      <Link to="/rules" aria-label="How standing works">
        <CircleHelp size={15} />
      </Link>
    </section>
  );
}
