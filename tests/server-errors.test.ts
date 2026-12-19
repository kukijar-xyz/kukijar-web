import { beforeEach, expect, it, vi } from "vitest";
import { page } from "../app/api/forms.server";
import { ApiError, checkOrigin } from "../app/api/http.server";
import { loader as callback } from "../app/routes/auth-callback";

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

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.unstubAllGlobals();
    captureException.mockClear();
});

it("reports a failed token exchange before it sends the user to the login page", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    const request = new Request("https://kukijar.xyz/auth/callback?code=1", {
        headers: { cookie: "kk_auth=" + encodeURIComponent('{"verifier":"v"}') },
    });

    const response = await callback({
        request,
        params: {},
        context: {},
    } as never);

    expect(response.headers.get("location")).toBe("/login?failed=1");

    expect(captureException).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
            properties: expect.objectContaining({
                $current_url: "https://kukijar.xyz/auth/callback?code=1",
            }),
        }),
    );
});

it("reports an API 5xx on a page and skips an API 4xx", async () => {
    const outage = new ApiError(503, "Unavailable");

    await expect(page(() => Promise.reject(outage))).rejects.toBeInstanceOf(Response);
    expect(captureException).toHaveBeenCalledWith(outage, expect.anything());
    captureException.mockClear();

    await expect(page(() => Promise.reject(new ApiError(404, "Not found")))).rejects.toBeInstanceOf(
        Response,
    );

    expect(captureException).not.toHaveBeenCalled();
});

it("reports a request that fails the origin check", () => {
    const request = new Request("https://kukijar.xyz/logout", {
        method: "POST",
        headers: { origin: "https://other.example" },
    });

    expect(() => checkOrigin(request)).toThrow(Response);
    expect(captureException).toHaveBeenCalledOnce();
});
