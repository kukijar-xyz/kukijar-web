import { date } from "@app/dates";
import type { Read } from "@routes/reads/components/read-card";

export function schedule(read: Read, group: "soon" | "underway") {
    let pace: string;

    if (read.pace_days === 7) {
        pace = "week";
    } else if (read.pace_days === 14) {
        pace = "2 weeks";
    } else {
        pace = read.pace_days + " days";
    }

    if (group === "soon") {
        return `starts ${date(read.starts_on)}, a chapter every ${pace}`;
    }

    if (read.current) {
        return `now on chapter ${read.current}${read.chapters ? " of " + read.chapters : ""}`;
    }

    return "under way";
}
