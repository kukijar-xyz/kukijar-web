import type { Notice } from "../utils/excerpts";
import { ActorNames } from "./actor-names";

export function NoticeSentence({ notice: n }: { notice: Notice }) {
  switch (n.kind) {
    case "reaction":
      if (!n.post_title) {
        return (
          <>
            <ActorNames notice={n} /> reacted to your kuki
          </>
        );
      }

      return (
        <>
          <ActorNames notice={n} /> reacted to{" "}
          <span className="max-desktop:hidden">your kuki</span>
          <strong className="desktop:hidden">{n.post_title}</strong>
        </>
      );
    case "follow":
      return (
        <>
          <ActorNames notice={n} /> started following{" "}
          <strong>{n.track?.title}</strong>
        </>
      );
    case "new_track":
      return (
        <>
          <ActorNames notice={n} /> started{" "}
          <span className="max-desktop:hidden">a new track: </span>
          <strong>{n.track?.title}</strong>
          {n.prompt === "open" && (
            <>
              <span className="max-desktop:hidden">
                . You follow only some of their tracks, so it isn’t in your feed
                yet.
              </span>
              <span className="desktop:hidden">. Add it to your feed?</span>
            </>
          )}
        </>
      );
    case "invite_accepted":
      return (
        <>
          <ActorNames notice={n} /> accepted your invite and joined kukijar
        </>
      );
    case "slop":
      if (!n.post_title) {
        return "A reader marked your kuki as slop";
      }

      return (
        <>
          A reader marked <span className="max-desktop:hidden">your kuki </span>
          <strong>“{n.post_title}”</strong> as slop
        </>
      );
    case "folded":
      return (
        <>
          Readers folded{" "}
          {n.post_title ? <strong>“{n.post_title}”</strong> : "your kuki"}
        </>
      );
    case "probation_ended":
      return (
        <>
          <strong>Your probation is over.</strong> Your kukis now show on
          Explore
          <span className="max-desktop:hidden">
            {" "}
            and topic pages, and you have invites to give
          </span>
          .
        </>
      );
    case "posting_open":
      return "You can post on kukijar";
    case "club_request":
      return (
        <>
          <ActorNames notice={n} /> asked to join {n.read?.title}
        </>
      );
    case "club_approved":
      return "You joined " + n.read?.title;
    case "club_removed":
      return "You left " + n.read?.title;
    case "chapter_open":
      return "A new chapter is open in " + n.read?.title;
    default:
      return "Your account has an update";
  }
}
