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
  profile: Schema<"Profile">;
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
      <header className="profile-head grid grid-cols-reads-header items-center gap-2.5 max-desktop:-mx-3 max-desktop:-mt-3 max-desktop:mb-3 max-desktop:bg-subtle max-desktop:px-4 max-desktop:pt-5 max-desktop:pb-3.5 desktop:mb-7 desktop:gap-x-3 desktop:gap-y-2">
        <Avatar person={profile} size="profile" />
        <div className="profile-name flex flex-wrap items-baseline gap-2 text-secondary max-desktop:col-span-full max-desktop:text-sm max-desktop:leading-ui desktop:gap-2.5">
          <h1 className="text-2xl leading-[1.2] font-bold tracking-tight wrap-anywhere text-content desktop:text-[34px]">
            {profile.name}
          </h1>
          <span>@{profile.handle}</span>
        </div>
        <div className="profile-action max-desktop:col-start-2 max-desktop:row-start-1 max-desktop:self-end">
          {renderProfileAction()}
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
      {tab && (
        <nav
          className="profile-tabs mb-3 flex items-end gap-6 border-b border-line desktop:mb-4.5"
          aria-label="Profile"
        >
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
            <span className="profile-private text-caption text-muted max-desktop:mx-1 max-desktop:-mt-3 max-desktop:w-full max-desktop:border-t max-desktop:border-line max-desktop:pt-3 desktop:mb-3 desktop:ml-auto">
              {renderEmptyMessage()}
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
        <span className="flex gap-0.75" aria-hidden="true">
          {goals.map((goal) => (
            <i
              className="size-1.75 rounded-full bg-line-strong data-[met=true]:bg-ink"
              key={goal.label}
              data-met={goal.met}
            />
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
          <strong className="font-semibold">On probation</strong>
          <p className="mt-1.5 mb-2.5">
            Your kukis reach only your followers for now.
          </p>
          <ul>
            {goals.map((goal) => {
              function renderGoalIcon() {
                if (goal.met) {
                  return <Check size={13} aria-label="Complete" />;
                }

                return <Circle size={11} aria-label="Pending" />;
              }

              return (
                <li
                  key={goal.label}
                  className="my-1 flex items-center gap-2 text-body"
                >
                  {renderGoalIcon()}
                  {goal.label}
                </li>
              );
            })}
          </ul>
          <footer className="mt-2.5 border-t border-line-soft pt-2.5 font-semibold">
            An invite from a full member ends it now.
          </footer>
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
    <section
      className="profile-standing mb-3 grid grid-cols-2 flex-wrap items-center gap-1.5 rounded-tile border border-line bg-card px-3.5 py-2 text-caption font-semibold desktop:mb-7 desktop:flex desktop:px-3 desktop:py-1.5 desktop:text-xs desktop:leading-ui"
      aria-label="Your standing"
    >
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
        <span className="font-medium text-secondary">today</span>
      </span>
      {renderInvites()}
      <Link to="/rules" aria-label="How standing works">
        <CircleHelp size={15} />
      </Link>
    </section>
  );
}
