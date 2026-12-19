import { test, expect } from "@playwright/test";

for (const width of [390, 1280]) {
    test(`profile keeps its header, private tabs and track actions at ${width}px`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 900 });

        await page.context().addCookies([
            {
                name: "kk_at",
                value: "fixture-session",
                httpOnly: true,
                url: "http://127.0.0.1:5178",
            },
            { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
        ]);

        await page.goto("/@ada");
        const main = page.getByRole("main");

        await expect(main.getByRole("link", { name: "New track" })).toBeVisible({
            visible: width === 1280,
        });

        const tabs = main.getByRole("navigation", { name: "Profile" });

        await page.evaluate(() => document.fonts.ready);

        const tabPositions = () =>
            tabs.locator("a:not(.new-track)").evaluateAll((links) =>
                links.map((link) => {
                    const { x, y, width, height } = link.getBoundingClientRect();

                    return { x, y, width, height };
                }),
            );

        const initialPositions = await tabPositions();

        for (const name of ["Drafts", "Saved", "Tracks"]) {
            await tabs.getByRole("link", { name, exact: true }).click();

            await expect(tabs.getByRole("link", { name, exact: true })).toHaveAttribute(
                "aria-current",
                "page",
            );

            expect(await tabPositions()).toEqual(initialPositions);

            await expect(tabs.getByRole("link", { name, exact: true })).toHaveCSS(
                "box-shadow",
                /inset/,
            );

            await expect(main.getByRole("heading", { name: "Ada Lovelace" })).toBeVisible();
            await expect(main.getByRole("region", { name: "Your standing" })).toBeVisible();

            if (name === "Saved") {
                const card = main.getByRole("article").first();

                await expect(card.getByRole("button", { name: "Remove from saved" })).toBeVisible();

                await expect(
                    card.locator('a[href="/@tom"]').filter({ hasText: "Tomás Ruiz" }),
                ).toBeVisible({ visible: width === 1280 });

                if (width === 1280) {
                    await expect(card).toHaveCSS("width", "600px");
                    await expect(card).toHaveCSS("height", "180px");
                }
            }

            expect(
                await page.evaluate(() => document.documentElement.scrollWidth),
            ).toBeLessThanOrEqual(width);
        }
    });
}

test("the follow picker saves only checked tracks and closes", async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.route("**/api/v1/users/tom/follows", (route) => route.fulfill({ json: {} }));
    await page.goto("/@tom");
    await page.locator("header").getByRole("button", { name: "Follow", exact: true }).click();
    const picker = page.getByRole("dialog");

    await picker.getByRole("checkbox").check();
    const request = page.waitForRequest((r) => r.url().endsWith("/users/tom/follows"));

    await picker.getByRole("button", { name: "Save" }).click();
    expect((await request).postDataJSON()).toEqual({ tracks: ["track-1"] });
    await expect(picker).toBeHidden();
});

test("probation shows the viewer’s remaining time", async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-probation", url },
        { name: "kk_notice", value: "1", url },
    ]);

    await page.goto("/@ada");
    await page.getByRole("button", { name: "Probation" }).click();
    await expect(page.getByText("4 more days")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByText("4 more days")).toBeHidden();
});

test("trust notifications keep the post and recovery date inside a narrow screen", async ({
    page,
}) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);

    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/notifications");
    await expect(page.getByText(/You’re now.*Steady/)).toBeVisible();
    await expect(page.getByText(/March 11 at the latest/)).toBeVisible();

    await expect(page.getByRole("link", { name: /A very long kuki/ })).toHaveAttribute(
        "href",
        "/p/post-1",
    );

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
