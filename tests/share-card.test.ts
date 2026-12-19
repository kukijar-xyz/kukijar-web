import { expect, test, vi } from "vitest";
import { storedPNG } from "@api/media.server";
import { cardResponse } from "@share-card/response.server";

vi.mock("@api/media.server", () => ({
    storedPNG: vi.fn(async () => new Uint8Array([1])),
}));

test("cards are stored per version, and only the current version is immutable", async () => {
    const render = async () => new Uint8Array([1]);

    const cache = async (url: string) =>
        (await cardResponse(new Request(url), "reads/r1", "abc", render)).headers.get(
            "Cache-Control",
        );

    expect(await cache("https://kukijar.xyz/og/reads/r1.png?v=abc")).toBe(
        "public, max-age=31536000, immutable",
    );

    expect(await cache("https://kukijar.xyz/og/reads/r1.png?v=old")).toBe("public, max-age=3600");
    expect(await cache("https://kukijar.xyz/og/reads/r1.png")).toBe("public, max-age=3600");
    expect(storedPNG).toHaveBeenCalledWith("cards/reads/r1-abc.png", render);
});
