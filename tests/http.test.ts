import { describe, it, expect, afterEach } from "vitest";
import { checkOrigin, cookie, safeNext, timezone, apiOrigin } from "../app/api/http.server";

afterEach(() => {
    delete process.env.APP_URL;
    delete process.env.API_URL;
});

describe("request boundaries", () => {
    it("rejects missing, null and foreign origins", () => {
        process.env.APP_URL = "https://kukijar.test";

        for (const origin of [
            undefined,
            "null",
            "https://evil.test",
            "https://kukijar.test.evil.test",
        ]) {
            expect(() =>
                checkOrigin(
                    new Request("http://internal/action", {
                        method: "POST",
                        headers: origin ? { origin } : {},
                    }),
                ),
            ).toThrow();
        }

        expect(() =>
            checkOrigin(
                new Request("http://internal/action", {
                    method: "POST",
                    headers: { origin: "https://kukijar.test" },
                }),
            ),
        ).not.toThrow();
    });

    it("accepts only local return paths", () => {
        for (const value of ["https://evil.test", "//evil.test", "/\\\\evil.test", "/x\ny"]) {
            expect(safeNext(value)).toBe("/");
        }

        expect(safeNext("/@ada?tab=saved")).toBe("/@ada?tab=saved");
    });

    it("handles broken cookies and invalid timezones", () => {
        const request = new Request("http://local", {
            headers: { cookie: "tz=%E0%A4; kk_at=private; tz_other=bad" },
        });

        expect(cookie(request, "kk_at")).toBe("private");
        expect(timezone(request)).toBe("UTC");

        expect(
            timezone(new Request("http://local", { headers: { cookie: "tz=Asia%2FBaku" } })),
        ).toBe("Asia/Baku");
    });

    it("rejects a credential-bearing or non-http API origin", () => {
        for (const value of [
            "file:///etc",
            "https://user:password@example.test",
            "https://example.test/path",
        ]) {
            process.env.API_URL = value;
            expect(apiOrigin).toThrow();
        }
    });
});
