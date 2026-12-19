import { relativeDate } from "../../../dates";

export function NoticeTime({ at }: { at?: string }) {
    return (
        <time
            className="text-caption text-muted desktop:absolute desktop:top-4 desktop:right-5 desktop:leading-ui"
            dateTime={at}
        >
            {relativeDate(at)}
        </time>
    );
}
