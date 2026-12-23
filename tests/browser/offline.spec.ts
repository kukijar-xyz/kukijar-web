import { test, expect } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

test("installable app opens offline with an empty feed", async ({ page, context }) => {
    await page.goto("/");
    const manifest = await page.request.get("/manifest.webmanifest");

    expect(manifest.ok()).toBe(true);
    expect((await manifest.json()).start_url).toBe("/");

    await page.evaluate(() => navigator.serviceWorker.ready);

    await expect
        .poll(() => page.evaluate(async () => !!(await caches.match("/offline"))))
        .toBe(true);

    await context.setOffline(true);
    await page.goto("/explore");
    await expect(page).toHaveURL(/\/offline$/);
    await expect(page.getByRole("heading", { name: "You’re offline." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Try again" })).toBeVisible();

    // The stylesheet came from the cache too.
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe(
        "rgba(0, 0, 0, 0)",
    );

    await context.setOffline(false);
    await page.getByRole("link", { name: "Try again" }).click();
    await expect(page).toHaveURL(/\/$/);
});

test("signing out forgets the cached shell", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);

    await expect
        .poll(() => page.evaluate(async () => !!(await caches.match("/offline"))))
        .toBe(true);

    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    await page.evaluate(() => fetch("/logout", { method: "POST" }));

    await expect
        .poll(() => page.evaluate(async () => !!(await caches.match("/offline"))))
        .toBe(false);
});
