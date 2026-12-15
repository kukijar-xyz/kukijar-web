import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const url = "http://127.0.0.1:5178";
  await page.context().addCookies([
    { name: "kk_at", value: "fixture-session", url },
    { name: "kk_notice", value: "1", url },
  ]);
});

for (const width of [390, 1280]) {
  test(`Explore sorts within the selected topic at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/explore?topic=math");
    const sort = page.getByRole("navigation", { name: "Sort tracks" });
    await sort.getByText("Newest").click();
    await expect(page).toHaveURL(/sort=new&topic=math/);
    await expect(sort.getByText("Newest")).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(page.getByRole("searchbox")).toHaveCount(1);
    await expect(page.getByRole("img", { name: /Posted in 8/ })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}

for (const width of [390, 1280]) {
  test(`Search clears, suggests, and filters results at ${width}px`, async ({
    page,
  }) => {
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
    await page
      .getByRole("navigation", { name: "Result type" })
      .getByText("Kukis")
      .click();
    await expect(page).toHaveURL(/q=topology&type=kukis/);
    await expect(page.locator(".result-tracks")).toHaveCount(0);
    await expect(page.getByText("Match in chunk 3")).toBeVisible();
    await field.focus();
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(field).toBeFocused();
    await expect(field).toHaveValue("");
    await expect(field).toHaveCSS("outline-style", "none");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });
}
