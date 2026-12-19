import { TextLink } from "../../../components/ui";
import type { Notice } from "../utils/excerpts";
import { noticePath } from "../utils/notice-path";
import {
  actorsStyle,
  excerptStyle,
  focusOnMount,
  noticeCopy,
  noticeRow,
} from "../utils/styles";
import { FollowPrompt } from "./follow-prompt";
import { NoticeActors } from "./notice-actors";
import { NoticeSentence } from "./notice-sentence";
import { NoticeTime } from "./notice-time";

export function NoticeRow({
  notice: x,
  isNew,
  focus,
}: {
  notice: Notice;
  isNew: boolean;
  focus: boolean;
}) {
  const grouped = x.kind === "reaction" || x.kind === "follow";

  return (
    <li
      className={noticeRow}
      data-new={isNew}
      tabIndex={focus ? -1 : undefined}
      ref={focus ? focusOnMount : undefined}
    >
      <div className={actorsStyle} aria-hidden="true">
        <NoticeActors notice={x} />
      </div>
      <div className={noticeCopy + " desktop:pr-11"}>
        <div>
          <TextLink to={noticePath(x)}>
            <NoticeSentence notice={x} />
          </TextLink>
          {!grouped && <NoticeTime at={x.at} />}
        </div>
        {x.kind === "follow" && !!x.actors?.[0]?.tracks?.length && (
          <small className="max-desktop:hidden">
            {x.actors[0].tracks.join(" · ")}
          </small>
        )}
        {x.kind === "folded" && (
          <small>
            It stays on your track, collapsed in feeds. Open it to read the
            reasons and edit.
          </small>
        )}
        {x.kind === "reaction" && x.excerpt && (
          <div className={excerptStyle + " max-desktop:hidden"}>
            {x.excerpt}
          </div>
        )}
        {x.reason && (
          <>
            <blockquote className="font-serif text-label leading-help text-body italic desktop:border-l-3 desktop:border-line-strong desktop:px-3 desktop:py-2 desktop:text-base desktop:leading-help">
              “{x.reason}”
            </blockquote>
            <small>
              Only you and moderators see this.
              <span className="max-desktop:hidden">
                {" "}
                The reader who sent it stays anonymous to you.
              </span>
            </small>
          </>
        )}
        {grouped && (
          <div className="notice-meta flex items-center text-caption text-muted desktop:gap-2 desktop:text-secondary">
            {x.reactions?.top?.map((kind) => (
              <span
                className="desktop:grid desktop:size-6.5 desktop:place-items-center desktop:rounded-full desktop:bg-card desktop:text-sm desktop:leading-normal desktop:ring-1 desktop:ring-line desktop:not-first:-ml-3.5"
                key={kind.id}
              >
                {kind.emoji}
              </span>
            ))}
            {x.reactions?.summary}
            <NoticeTime at={x.at} />
          </div>
        )}
        {x.kind === "new_track" && x.prompt === "open" && (
          <FollowPrompt notice={x} />
        )}
      </div>
    </li>
  );
}
