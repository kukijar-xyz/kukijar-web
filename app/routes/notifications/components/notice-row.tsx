import { Link } from "react-router";
import { cn, TextLink } from "@components/ui";
import type { Notice } from "@routes/notifications/utils/excerpts";
import { noticePath } from "@routes/notifications/utils/notice-path";
import {
    actorsStyle,
    excerptStyle,
    focusOnMount,
    noticeCopy,
    noticeRow,
} from "@routes/notifications/utils/styles";
import { ClubDetails } from "./club-details";
import { FollowPrompt } from "./follow-prompt";
import { NoticeActors } from "./notice-actors";
import { NoticeSentence } from "./notice-sentence";
import { NoticeTime } from "./notice-time";

export function NoticeRow({
    notice,
    isNew,
    focus,
}: {
    notice: Notice;
    isNew: boolean;
    focus: boolean;
}) {
    const grouped = notice.kind === "reaction" || notice.kind === "follow";

    return (
        <li
            className={noticeRow}
            data-new={isNew}
            tabIndex={focus ? -1 : undefined}
            ref={focus ? focusOnMount : undefined}
        >
            <div className={actorsStyle} aria-hidden="true">
                <NoticeActors notice={notice} />
            </div>
            <div className={noticeCopy + " desktop:pr-11"}>
                <div>
                    <TextLink to={noticePath(notice)}>
                        <NoticeSentence notice={notice} />
                    </TextLink>
                    {!grouped && <NoticeTime at={notice.at} />}
                </div>
                {notice.kind === "follow" && !!notice.actors?.[0]?.tracks?.length && (
                    <small className="max-desktop:hidden">
                        {notice.actors[0].tracks.join(" · ")}
                    </small>
                )}
                {(notice.kind === "comment" ||
                    notice.kind === "reply" ||
                    notice.kind === "mention") && (
                    <>
                        {notice.excerpt && (
                            <div className={cn(excerptStyle, "line-clamp-2 whitespace-normal")}>
                                {notice.excerpt}
                            </div>
                        )}
                        <Link
                            to={noticePath(notice)}
                            className="-mb-1 -ml-2.5 inline-flex h-8 items-center self-start rounded-button px-2.5 text-caption font-semibold text-secondary hover:bg-soft"
                        >
                            Reply
                        </Link>
                    </>
                )}
                {notice.kind === "folded" && (
                    <small>
                        It stays on your track, collapsed in feeds. Open it to read the reasons and
                        edit.
                    </small>
                )}
                {notice.kind === "reaction" && notice.excerpt && (
                    <div className={excerptStyle + " max-desktop:hidden"}>{notice.excerpt}</div>
                )}
                {notice.reason && (
                    <>
                        <blockquote className="font-serif text-label leading-help text-body italic desktop:border-l-3 desktop:border-line-strong desktop:px-3 desktop:py-2 desktop:text-base desktop:leading-help">
                            “{notice.reason}”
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
                        {notice.reactions?.top?.map((kind) => (
                            <span
                                className="desktop:grid desktop:size-6.5 desktop:place-items-center desktop:rounded-full desktop:bg-card desktop:text-sm desktop:leading-normal desktop:ring-1 desktop:ring-line desktop:not-first:-ml-3.5"
                                key={kind.id}
                            >
                                {kind.emoji}
                            </span>
                        ))}
                        {notice.reactions?.summary}
                        <NoticeTime at={notice.at} />
                    </div>
                )}
                <ClubDetails notice={notice} />
                {notice.kind === "new_track" && notice.prompt === "open" && (
                    <FollowPrompt notice={notice} />
                )}
            </div>
        </li>
    );
}
