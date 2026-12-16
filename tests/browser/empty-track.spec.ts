import { expect, test } from "@playwright/test";

for (const theme of ["light", "dark"] as const) {
  for (const viewer of ["owner", "reader", "guest"]) {
    test(`empty track card for ${viewer} in ${theme} mode`, async ({
      page,
      baseURL,
    }) => {
      const url = baseURL!;
      await page.context().addCookies([{ name: "kk_notice", value: "1", url }]);
      if (viewer !== "guest") {
        await page
          .context()
          .addCookies([{ name: "kk_at", value: "fixture-session", url }]);
      }
      await page.emulateMedia({ colorScheme: theme });
      let handle = "tom";
      if (viewer === "owner") {
        handle = "ada";
      }
      await page.goto(`/@${handle}/operating-systems`);
      const card = page.locator(".track-empty");
      await expect(card.getByRole("heading")).toHaveText(
        "No kukis on Operating Systems yet",
      );
      if (viewer === "owner") {
        await expect(card).toContainText(
          "Each kuki shows here and in your followers’ feeds.",
        );
      } else {
        await expect(card).not.toContainText("Post what you learn");
      }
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
    });
  }
}
