import { test, expect } from "@playwright/test";

test("invitation keeps the return path for both OAuth providers", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/invite/example");
    await expect(page.getByText("Come read together.", { exact: false })).toBeVisible();

    for (const provider of ["github", "google"]) {
        await expect(page.locator(`a[href^="/auth/${provider}"]`)).toHaveAttribute(
            "href",
            `/auth/${provider}?next=%2Finvite%2Fexample`,
        );
    }

    await expect(page.getByRole("link", { name: "Learning topology" })).toHaveAttribute(
        "href",
        "/@tom/learning-topology",
    );
});
