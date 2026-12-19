import { afterEach, expect, it, vi } from "vitest";
import { proxy } from "../app/api/proxy.server";

// The PostHog client starts when the module loads, so set the env before the imports.
const { captureException } = vi.hoisted(() => {
    vi.stubEnv("PROD", true);
    vi.stubEnv("VITE_POSTHOG_KEY", "phc_test");

    return { captureException: vi.fn() };
});

vi.mock("posthog-node", () => ({
    PostHog: vi.fn(function () {
        return { captureException };
    }),
}));

afterEach(() => vi.unstubAllGlobals());

it("forwards the exact API method, path and body with the session token", async () => {
    const upstream = vi.fn().mockResolvedValue(Response.json({ saved: true }));

    vi.stubGlobal("fetch", upstream);

    const response = await proxy(
        new Request("http://localhost/api/v1/posts/post-1/save", {
            method: "PUT",
            headers: {
                origin: "http://localhost",
                cookie: "kk_at=secret; tz=Europe/Berlin",
                authorization: "Bearer injected",
            },
        }),
    );

    expect(upstream).toHaveBeenCalledOnce();
    const [url, options] = upstream.mock.calls[0];

    expect(String(url)).toBe("http://127.0.0.1:8080/api/v1/posts/post-1/save");
    expect(options.method).toBe("PUT");
    expect(options.headers.get("authorization")).toBe("Bearer secret");
    expect(options.headers.get("x-timezone")).toBe("Europe/Berlin");
    expect(await response.text()).toBe('{"saved":true}');
});

it("sends the session token with reads too", async () => {
    const upstream = vi.fn().mockResolvedValue(new Response("{}"));

    vi.stubGlobal("fetch", upstream);

    await proxy(
        new Request("http://localhost/api/v1/drafts", {
            headers: { cookie: "kk_at=secret" },
        }),
    );

    const [url, options] = upstream.mock.calls[0];

    expect(String(url)).toBe("http://127.0.0.1:8080/api/v1/drafts");
    expect(options.headers.get("authorization")).toBe("Bearer secret");
});

it("rejects foreign-origin writes and never proxies token endpoints", async () => {
    const upstream = vi.fn();

    vi.stubGlobal("fetch", upstream);

    await expect(
        proxy(
            new Request("http://localhost/api/v1/posts/id/save", {
                method: "PUT",
                headers: { origin: "https://evil.test" },
            }),
        ),
    ).rejects.toMatchObject({ status: 403 });

    expect((await proxy(new Request("http://localhost/api/v1/auth/refresh"))).status).toBe(404);
    expect(upstream).not.toHaveBeenCalled();
});

it("preserves validation errors and reports connection failures", async () => {
    const upstream = vi
        .fn()
        .mockResolvedValue(
            Response.json(
                { error: { message: "Name is required", field: "display_name" } },
                { status: 422 },
            ),
        );

    vi.stubGlobal("fetch", upstream);
    const response = await proxy(new Request("http://localhost/api/v1/me"));

    expect(response.status).toBe(422);

    expect(await response.json()).toEqual({
        error: { message: "Name is required", field: "display_name" },
    });

    vi.spyOn(console, "error").mockImplementation(() => {});
    const offline = new Error("offline");

    upstream.mockRejectedValue(offline);
    expect((await proxy(new Request("http://localhost/api/v1/me"))).status).toBe(502);
    expect(captureException).toHaveBeenCalledWith(offline, expect.anything());
});
