import { createHash } from "node:crypto";
import type { LoaderFunctionArgs } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { loader as start } from "../app/routes/auth-start";
import { loader as callback } from "../app/routes/auth-callback";

afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

const args = (url: string, cookie = "", provider?: string) =>
    ({
        request: new Request(url, { headers: { cookie } }),
        params: { provider },
    }) as unknown as LoaderFunctionArgs;

function flowCookie(response: Response) {
    const header = response.headers.get("set-cookie")!;

    return header.slice(0, header.indexOf(";"));
}

it("starts sign-in at the API with an S256 challenge of a stored verifier", () => {
    vi.stubEnv("APP_URL", "https://kukijar.xyz");
    vi.stubEnv("API_URL", "https://api.kukijar.xyz");
    const response = start(args("http://kukijar.xyz/auth/google?next=/p/1", "", "google"));
    const location = new URL(response.headers.get("location")!);

    expect(location.origin + location.pathname).toBe("https://api.kukijar.xyz/auth/google");
    const header = response.headers.get("set-cookie")!;

    expect(header).toContain("Path=/auth/callback; HttpOnly; SameSite=Lax");
    expect(header).toContain("; Secure");
    const flow = JSON.parse(decodeURIComponent(flowCookie(response).slice("kk_auth=".length)));

    expect(flow.next).toBe("/p/1");

    expect(location.searchParams.get("code_challenge")).toBe(
        createHash("sha256").update(flow.verifier).digest("base64url"),
    );
});

it("rejects unknown providers and unsafe next paths", () => {
    expect(() => start(args("http://localhost/auth/apple", "", "apple"))).toThrow();
    const response = start(args("http://localhost/auth/github?next=//evil.test", "", "github"));
    const flow = JSON.parse(decodeURIComponent(flowCookie(response).slice("kk_auth=".length)));

    expect(flow.next).toBe("/");
});

it("trades the code and verifier for a session cookie", async () => {
    const upstream = vi.fn().mockResolvedValue(
        Response.json({
            token: "new-token",
            expires_at: new Date(Date.now() + 86400_000).toISOString(),
        }),
    );

    vi.stubGlobal("fetch", upstream);
    const flow = encodeURIComponent(JSON.stringify({ verifier: "the-verifier", next: "/write" }));

    const response = await callback(
        args("http://localhost/auth/callback?code=abc", "kk_auth=" + flow),
    );

    const request: Request = upstream.mock.calls[0][0];

    expect(request.url).toBe("http://127.0.0.1:8080/api/v1/auth/token");

    expect(await request.json()).toEqual({
        code: "abc",
        code_verifier: "the-verifier",
    });

    expect(response.headers.get("location")).toBe("/write");
    const cookies = response.headers.getSetCookie();

    expect(cookies[0]).toMatch(/^kk_auth=; .*Max-Age=0/);
    expect(cookies[1]).toMatch(/^kk_at=new-token; Path=\/; HttpOnly; .*Max-Age=86\d{3}/);
});

it("sends failed and cancelled sign-ins back to the login page", async () => {
    const upstream = vi
        .fn()
        .mockResolvedValue(Response.json({ error: { message: "Expired." } }, { status: 401 }));

    vi.stubGlobal("fetch", upstream);
    const flow = "kk_auth=" + encodeURIComponent('{"verifier":"v"}');

    for (const [url, cookie, location] of [
        ["http://localhost/auth/callback?error=cancelled", flow, "/login?cancelled=1"],
        ["http://localhost/auth/callback?error=failed", flow, "/login?failed=1"],
        ["http://localhost/auth/callback?code=abc", "", "/login?failed=1"],
        ["http://localhost/auth/callback?code=abc", flow, "/login?failed=1"],
    ]) {
        const response = await callback(args(url, cookie));

        expect(response.headers.get("location")).toBe(location);
        expect(response.headers.getSetCookie()).toHaveLength(1);
    }

    expect(upstream).toHaveBeenCalledOnce();
});
