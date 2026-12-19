import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { date, relativeDate } from "@app/dates";

const now = new Date("2026-12-19T12:00:00Z");

function ago(seconds: number) {
    return new Date(now.getTime() - seconds * 1000).toISOString();
}

describe("relativeDate", () => {
    beforeEach(() => vi.useFakeTimers({ now }));

    afterEach(() => vi.useRealTimers());

    it("gives the short form for the last week", () => {
        expect(relativeDate(ago(10))).toBe("now");
        expect(relativeDate(ago(5 * 60))).toBe("5m");
        expect(relativeDate(ago(59 * 60 + 50))).toBe("59m");
        expect(relativeDate(ago(3 * 3600))).toBe("3h");
        expect(relativeDate(ago(6.9 * 86400))).toBe("6d");
    });

    it("gives the long form", () => {
        expect(relativeDate(ago(10), "long")).toBe("just now");
        expect(relativeDate(ago(60), "long")).toBe("1 minute ago");
        expect(relativeDate(ago(2 * 86400), "long")).toBe("2 days ago");
    });

    it("gives the date after a week", () => {
        expect(relativeDate(ago(8 * 86400))).toBe("Dec 11");
        expect(relativeDate(ago(8 * 86400), "long")).toBe("Dec 11");
    });

    it("gives an empty string for no value", () => {
        expect(relativeDate()).toBe("");
    });
});

describe("date", () => {
    it("formats in UTC", () => {
        expect(date("2026-12-19T23:30:00Z")).toBe("Dec 19");
        expect(date("2026-12-19T00:30:00Z", "d MMMM")).toBe("19 December");
        expect(date("2026-12-19T00:30:00Z", "MMMM d")).toBe("December 19");
        expect(date()).toBe("");
    });
});
