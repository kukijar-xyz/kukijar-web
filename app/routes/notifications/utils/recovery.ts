import { date } from "@app/dates";

export function recovery(level?: number, until?: string) {
    if (level === 1) {
        return "Each fold’s trust comes back when the kuki unfolds, or after 90 days. Editing it is the fastest way back.";
    }

    return (
        "The trust comes back when it unfolds, or " +
        (until ? "on " + date(until, "MMMM d") + " at the latest." : "after 90 days.")
    );
}
