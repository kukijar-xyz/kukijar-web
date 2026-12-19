import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);
});

for (const width of [390, 1280]) {
    test(`Following shows the track, owner and unfollow action at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.goto("/following");
        const card = page.getByRole("article");

        await expect(card.getByRole("link", { name: "Learning topology" })).toHaveAttribute(
            "href",
            "/@tom/learning-topology",
        );

        await expect(card.getByRole("link", { name: "by Tomás Ruiz" })).toHaveAttribute(
            "href",
            "/@tom",
        );

        await expect(card).toContainText("· active");
        await expect(card.getByRole("img", { name: /Posted in/ })).toHaveCount(0);

        await page.route("**/api/v1/tracks/track-1/follow", (route) =>
            route.fulfill({ status: 204 }),
        );

        const request = page.waitForRequest("**/api/v1/tracks/track-1/follow");

        await card.getByRole("button", { name: "Following, unfollow track" }).click();
        expect((await request).method()).toBe("DELETE");
    });

    test(`Explore shows tracks without sort controls at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.goto("/explore?topic=math");
        await expect(page.getByRole("article")).not.toContainText("Latest:");
        await expect(page.getByRole("navigation", { name: "Sort tracks" })).toHaveCount(0);
        await expect(page.getByRole("searchbox")).toHaveCount(1);
        await expect(page.getByRole("img", { name: /Posted in 8/ })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
}

for (const width of [390, 1280]) {
    test(`Search clears, suggests, and filters results at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await page.goto("/explore");
        const field = page.getByRole("searchbox");

        await field.fill("missing");
        await field.press("Enter");
        await expect(page.getByText("Nothing matches “missing”")).toBeVisible();
        await page.getByRole("link", { name: "topology", exact: true }).click();
        await expect(field).toHaveValue("topology");
        await expect(page.locator(".result-tracks mark")).toHaveText("topology");
        await expect(page.getByText("A topology & its open sets.")).toBeVisible();
        await page.getByRole("navigation", { name: "Result type" }).getByText("Kukis").click();
        await expect(page).toHaveURL(/q=topology&type=kukis/);
        await expect(page.locator(".result-tracks")).toHaveCount(0);
        await expect(page.getByText("Match in chunk 3")).toBeVisible();
        await field.focus();
        await page.getByRole("button", { name: "Clear search" }).click();
        await expect(field).toBeFocused();
        await expect(field).toHaveValue("");
        await expect(field).toHaveCSS("outline-style", "none");
        await expect(page.getByRole("search")).toHaveCSS("outline-style", "none");
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
}
