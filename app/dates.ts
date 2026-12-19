const longTime = new Intl.RelativeTimeFormat("en");

export function relativeDate(value?: string, style: "short" | "long" = "short") {
    if (!value) {
        return "";
    }

    const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(value)) / 60000));

    if (minutes < 1) {
        return "now";
    }

    if (minutes < 60) {
        if (style === "long") {
            return longTime.format(-minutes, "minute");
        }

        return `${minutes}m`;
    }

    if (minutes < 1440) {
        const count = Math.floor(minutes / 60);

        if (style === "long") {
            return longTime.format(-count, "hour");
        }

        return `${count}h`;
    }

    if (minutes < 10080) {
        const count = Math.floor(minutes / 1440);

        if (style === "long") {
            return longTime.format(-count, "day");
        }

        return `${count}d`;
    }

    return date(value);
}

export function date(value?: string) {
    if (value) {
        return new Date(value).toLocaleDateString("en", {
            day: "numeric",
            month: "short",
            timeZone: "UTC",
        });
    }

    return "";
}
