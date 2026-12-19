import { test, expect } from "@playwright/test";

for (const width of [390, 1280]) {
    test(
        "onboarding previews the profile and checks handles at " + width + "px",
        async ({ page }) => {
            const url = "http://127.0.0.1:5178";

            await page.context().addCookies([{ name: "kk_at", value: "fixture-session", url }]);
            await page.setViewportSize({ width, height: 900 });

            await page.route("**/api/v1/handles/*", (route) =>
                route.fulfill({
                    json: route.request().url().endsWith("/amira")
                        ? { available: false, message: "That handle is taken." }
                        : { available: true },
                }),
            );

            await page.goto("/onboarding?next=%2Freads");
            await page.getByLabel("Name", { exact: true }).fill("Amira Haddad");
            const handle = page.getByLabel("Handle", { exact: true });

            await handle.fill("@Amira");

            await expect(
                page.locator(".error-toast").getByText("That handle is taken."),
            ).toBeVisible();

            const submit = page.getByRole("button", {
                name: "Continue to your feed",
            });

            await expect(submit).toBeDisabled();
            await handle.fill("amira_reads");
            await expect(page.getByText("✓ @amira_reads is available")).toBeVisible();
            await page.getByLabel("orange").check();

            await expect(page.locator(".identity-preview")).toContainText(
                "AHAmira Haddad@amira_reads",
            );

            await expect(page.locator(".identity-preview .avatar-post")).toHaveCSS(
                "color",
                "rgb(255, 255, 255)",
            );

            const request = page.waitForRequest(
                (r) => r.method() === "POST" && r.url().endsWith("/api/v1/me"),
            );

            await submit.click();

            expect((await request).postDataJSON()).toEqual({
                display_name: "Amira Haddad",
                handle: "amira_reads",
                color: "orange",
            });

            await expect(page).toHaveURL(/\/reads$/);
        },
    );
}

test("onboarding uses the provider and suggested name from the signed-in 403", async ({ page }) => {
    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-onboarding",
            url: "http://127.0.0.1:5178",
        },
    ]);

    await page.goto("/reads");
    await expect(page).toHaveURL(/onboarding\?next=%2Freads/);
    await expect(page.getByText("Signed in with Apple")).toBeVisible();
    await expect(page.getByLabel("Name", { exact: true })).toHaveValue("Amira Haddad");
    await expect(page.locator("body")).not.toContainText("fixture-onboarding");
});
