import { UTCDate } from "@date-fns/utc";
import { format } from "date-fns";
import TimeAgo, { type Step } from "javascript-time-ago";
import en from "javascript-time-ago/locale/en";

TimeAgo.addDefaultLocale(en);

const timeAgo = new TimeAgo("en");

// Minutes, hours and days for the last week, then the date. Round down, so 59 minutes stays "59m".
const steps: Step[] = [
    { formatAs: "now" },
    { minTime: 60, formatAs: "minute" },
    { minTime: 60 * 60, formatAs: "hour" },
    { minTime: 24 * 60 * 60, formatAs: "day" },
    { minTime: 7 * 24 * 60 * 60, format: (value) => date(new Date(value).toISOString()) },
];

// "short" gives "5m", "3h", "2d". "long" gives "5 minutes ago".
export function relativeDate(value?: string, style: "short" | "long" = "short") {
    if (!value) {
        return "";
    }

    return timeAgo.format(new Date(value), {
        steps,
        labels: style === "short" ? "mini" : "long",
        round: "floor",
    });
}

// Format in UTC, so the server and the browser show the same day.
export function date(value?: string, pattern = "MMM d") {
    if (!value) {
        return "";
    }

    return format(new UTCDate(value), pattern);
}
