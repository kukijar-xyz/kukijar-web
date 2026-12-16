import { expect, test } from "@playwright/test";

for (const theme of ["light", "dark"] as const) {
  test(`empty track guidance is for owners only in ${theme} mode`, async ({
    page,
    baseURL,
  }) => {
    await page.context().addCookies([
      { name: "kk_at", value: "fixture-session", url: baseURL! },
      { name: "kk_notice", value: "1", url: baseURL! },
    ]);
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/@ada/operating-systems");
    const card = page.locator(".track-empty");
    await expect(card.getByRole("heading")).toHaveText(
      "No kukis on Operating Systems yet",
    );
    await expect(card).toContainText(
      "Each kuki shows here and in your followers’ feeds.",
    );
    await expect(card).toHaveCSS("border-style", "dashed");
    await expect(card.locator("svg")).toHaveCSS("width", "24px");
    for (const [width, padding, font] of [
      [1280, "40px 24px", "18px"],
      [390, "28px 16px", "17px"],
    ] as const) {
      await page.setViewportSize({ width, height: 844 });
      await expect(card).toHaveCSS("padding", padding);
      await expect(card.getByRole("heading")).toHaveCSS("font-size", font);
      await expect(
        page.getByRole("link", { name: "Roadmap", exact: true }),
      ).toBeVisible();
    }
    await page.goto("/@tom/operating-systems");
    await expect(page.getByText("No kukis on this track yet.")).toBeVisible();
    await expect(card).toHaveCount(0);
  });
}
