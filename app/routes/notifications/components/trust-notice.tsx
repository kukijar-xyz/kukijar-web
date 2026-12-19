import { relativeDate } from "@app/dates";
import { TextLink } from "@components/ui";
import type { Notice } from "@routes/notifications/utils/excerpts";
import { recovery } from "@routes/notifications/utils/recovery";
import {
    actorsStyle,
    excerptStyle,
    focusOnMount,
    noticeCopy,
    noticeRow,
} from "@routes/notifications/utils/styles";

export function TrustNotice({ item, focus }: { item: Notice; focus: boolean }) {
    const { level, why, up, until } = item.trust!;
    const tier = ["", "Rebuilding", "Steady", "Trusted"][level ?? 0];
    const icon = ["", "🌧️", "🌤️", "☀️"][level ?? 0];
    const regained = why === "unfold" || why === "expired";

    const description = {
        fold:
            level === 1
                ? "Another kuki was folded, so your reactions count for less for now."
                : "Readers folded one of your kukis, and that lowered your trust.",
        unfold: "Readers unfolded your kuki after your edit, so its trust came back. Your reactions count as before.",
        expired: "The fold no longer affects your trust.",
        break: "You haven’t posted a kuki in over 60 days, so your trust drifted back. It stops as soon as you post.",
        gain: "Months of weekly kukis that members reacted to and saved got you here. Your reactions now count for more.",
    };

    return (
        <li
            className={noticeRow}
            data-new={!!item.new}
            tabIndex={focus ? -1 : undefined}
            ref={focus ? focusOnMount : undefined}
        >
            <div className={actorsStyle + " bg-soft text-lg leading-ui"} aria-hidden="true">
                {icon}
                <b
                    className="absolute -right-0.5 -bottom-0.5 grid size-4.5 place-items-center rounded-full border border-line bg-card text-xs leading-ui font-semibold data-up:bg-success-bg data-up:text-success"
                    data-up={up || undefined}
                >
                    {up ? "↑" : "↓"}
                </b>
            </div>
            <div className={noticeCopy + " desktop:pr-7"}>
                <div>
                    <strong>
                        {regained ? "You’re back to" : "You’re now"} {icon} {tier}
                    </strong>
                    <time
                        className="text-caption text-muted desktop:absolute desktop:right-5 desktop:leading-ui"
                        dateTime={item.at}
                    >
                        {relativeDate(item.at)}
                    </time>
                </div>
                <p className="text-sm leading-copy desktop:leading-normal text-body">
                    {description[why ?? "gain"]}
                </p>
                {item.post_id && (item.post_title || item.excerpt) && (
                    <TextLink className={excerptStyle} to={"/p/" + item.post_id}>
                        {item.post_title || item.excerpt}
                    </TextLink>
                )}
                {why === "fold" && <small>{recovery(level, until)}</small>}
                {why === "break" && (
                    <TextLink
                        className="self-start rounded-input border border-line px-3.5 py-2 font-semibold text-ink"
                        to="/write"
                    >
                        Post a kuki
                    </TextLink>
                )}
            </div>
        </li>
    );
}
