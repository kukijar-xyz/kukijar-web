import { expect, test } from "@playwright/test";

test("first load renders HTML and navigation keeps the document without a loading bar", async ({
    page,
}) => {
    await page
        .context()
        .addCookies([{ name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" }]);

    const response = await page.goto("/", { waitUntil: "networkidle" });

    expect(await response!.text()).toMatch(/<h1[^>]*>Learn and build in public\.<\/h1>/);
    const documents: string[] = [];

    page.on("request", (request) => {
        if (request.isNavigationRequest()) {
            documents.push(request.url());
        }
    });

    await page.route("**/explore.data*", async (route) => {
        await expect(page.locator("main")).toHaveAttribute("aria-busy", "true");
        await expect(page.getByText("Loading…", { exact: true })).toHaveCount(0);
        await route.continue();
    });

    await page.getByRole("link", { name: "Explore", exact: true }).first().click();
    await expect(page).toHaveURL(/\/explore$/);
    expect(documents).toEqual([]);
});

test("a slow invite shows progress on its submit button and prevents a second submission", async ({
    page,
}) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_notice", value: "1", url },
        { name: "kk_at", value: "fixture-session", url },
    ]);

    await page.goto("/invites");
    const submit = page.getByRole("button", { name: "Create invite link" });
    let release!: () => void;

    const waiting = new Promise<void>((resolve) => {
        release = resolve;
    });

    await page.route("**/api/v1/invites", async (route) => {
        await waiting;

        await route.fulfill({
            status: 503,
            json: { error: { message: "Please retry." } },
        });
    });

    await submit.click();

    try {
        await expect(submit).toBeDisabled();
        await expect(submit).toHaveAttribute("aria-busy", "true");
        await expect(submit.locator("svg")).toBeVisible();
    } finally {
        release();
    }

    await expect(page.locator(".error-toast")).toContainText("Please retry.");
    await expect(submit).toBeEnabled();
});

test("post links prefetch on intent without opening the post", async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_notice", value: "1", url },
        { name: "kk_at", value: "fixture-session", url },
    ]);

    await page.goto("/", { waitUntil: "networkidle" });
    const prefetch = page.locator('link[rel="prefetch"][href*="/p/post-1.data"]');

    await expect(prefetch).toHaveCount(0);

    const title = page.getByRole("link", {
        name: "A different way to see a circle",
        exact: true,
    });

    await title.hover();
    await expect(prefetch.first()).toBeAttached();
    await expect(page).toHaveURL(url + "/");
});

test("the mobile tab bar stays compact and marks a tapped tab before a slow page loads", async ({
    page,
}) => {
    const url = "http://127.0.0.1:5178";

    await page.setViewportSize({ width: 375, height: 667 });

    await page.context().addCookies([
        { name: "kk_notice", value: "1", url },
        { name: "kk_at", value: "fixture-session", url },
    ]);

    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Mobile navigation" });

    expect((await nav.boundingBox())!.height).toBeLessThan(64);

    let release!: () => void;

    const waiting = new Promise<void>((resolve) => {
        release = resolve;
    });

    await page.route("**/explore.data*", async (route) => {
        await waiting;
        await route.continue();
    });

    const explore = nav.getByRole("link", { name: "Explore" });

    await explore.click();
    await expect(explore).toHaveAttribute("aria-current", "page");
    await expect(page).not.toHaveURL(/\/explore$/);
    release();
    await expect(page).toHaveURL(/\/explore$/);
});
