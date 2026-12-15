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
    await expect(main.getByRole("link", { name: "New track" })).toBeVisible();
    const tabs = main.getByRole("navigation", { name: "Profile" });
    for (const name of ["Drafts", "Saved", "Tracks"]) {
      await tabs.getByRole("link", { name, exact: true }).click();
      await expect(
        tabs.getByRole("link", { name, exact: true }),
      ).toHaveAttribute("aria-current", "page");
      await expect(
        main.getByRole("heading", { name: "Ada Lovelace" }),
      ).toBeVisible();
      await expect(
        main.getByRole("region", { name: "Your standing" }),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  });
}
