import { afterEach, describe, expect, it, vi } from "vitest";
import { loader } from "../app/routes/demo";
import type { LoaderFunctionArgs } from "react-router";

const request = (url = "http://127.0.0.1:5173/__demo") =>
    ({ request: new Request(url) }) as LoaderFunctionArgs;

afterEach(() => vi.unstubAllEnvs());

describe("local demo entry", () => {
    it("creates only the fake HttpOnly session in explicitly enabled development", () => {
        vi.stubEnv("NODE_ENV", "development");
        vi.stubEnv("KUKIJAR_MOCK", "1");
        const response = loader(request());

        expect(response.status).toBe(302);

        expect(response.headers.get("Set-Cookie")).toBe(
            "kk_at=fixture-session; Path=/; HttpOnly; SameSite=Lax",
        );
    });

    it.each(["production", "test"])("is inaccessible in %s even when enabled", (environment) => {
        vi.stubEnv("NODE_ENV", environment);
        vi.stubEnv("KUKIJAR_MOCK", "1");
        expect(() => loader(request())).toThrow();
    });

    it("requires the demo command and a loopback hostname", () => {
        vi.stubEnv("NODE_ENV", "development");
        vi.stubEnv("KUKIJAR_MOCK", "");
        expect(() => loader(request())).toThrow();
        vi.stubEnv("KUKIJAR_MOCK", "1");
        expect(() => loader(request("https://kukijar.com/__demo"))).toThrow();
    });

    it("can switch to the signed-out view without OAuth", () => {
        vi.stubEnv("NODE_ENV", "development");
        vi.stubEnv("KUKIJAR_MOCK", "1");

        expect(
            loader(request("http://127.0.0.1:5173/__demo?as=guest")).headers.get("Set-Cookie"),
        ).toContain("Max-Age=0");
    });
});
