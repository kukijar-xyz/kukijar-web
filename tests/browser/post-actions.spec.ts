import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const url = "http://127.0.0.1:5178";
  await page.context().addCookies([
    { name: "kk_at", value: "fixture-session", url },
    { name: "kk_notice", value: "1", url },
  ]);
});

test("canceling native share is silent and leaves the clipboard alone", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      value: async () => {
        throw new DOMException("Canceled", "AbortError");
      },
    });
  });
  await page.goto("/");
  await page.evaluate(() => navigator.clipboard.writeText("unchanged"));
  const actions = page.locator(".post-actions");
  const before = await actions.innerText();
  await actions.getByRole("button", { name: "Share" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "unchanged",
  );
  expect(await actions.innerText()).toBe(before);
  await expect(actions.locator("input,[role=status],[role=alert]")).toHaveCount(
    0,
  );
});

test("copying a link confirms in place without a layout shift", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "share", { value: undefined }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = page.locator(".share-post");
  const before = await button.boundingBox();
  await button.click();
  await expect(button).toHaveAccessibleName("Link copied");
  expect(await button.boundingBox()).toEqual(before);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "http://127.0.0.1:5178/p/post-1",
  );
  await expect(button).toHaveAccessibleName("Share");
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(
    "reaction shows immediately and rolls back after rejection (" +
      reducedMotion +
      ")",
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      let release!: () => void;
      const pending = new Promise<void>((resolve) => {
        release = resolve;
      });
      await page.route("**/api/v1/posts/post-1/reaction", async (route) => {
        await pending;
        await route.fulfill({
          status: 422,
          json: { error: { message: "Try a different reaction." } },
        });
      });
      await page.goto("/");
      const react = page.getByRole("button", { name: "React", exact: true });
      await react.click();
      await page.getByRole("menuitem", { name: "Dope" }).click();
      const emoji = page.locator(".reaction-toggle .reaction-emoji");
      await expect(emoji).toHaveText("🔥");
      await expect(page.locator(".reaction-toggle")).toHaveAttribute(
        "aria-busy",
        "true",
      );
      if (reducedMotion === "reduce") {
        await expect(emoji).toHaveCSS("transform", "none");
      } else {
        await expect(emoji).not.toHaveCSS("transform", "none");
        await expect(emoji).toHaveCSS("transform", "none");
      }
      release();
      await expect(page.getByRole("alert")).toContainText(
        "Try a different reaction.",
      );
      await expect(react).toBeEnabled();
      await expect(emoji).toHaveCount(0);
    },
  );
}

test("authors can filter positive reactions while Slop stays anonymous", async ({
  page,
}) => {
  await page
    .context()
    .addCookies([
      { name: "kk_at", value: "fixture-session", url: "http://127.0.0.1:5178" },
    ]);
  await page.goto("/p/post-1");
  await page.getByRole("button", { name: "See who reacted" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("listitem")).toHaveCount(2);
  await dialog.getByRole("button", { name: "Insightful" }).click();
  await expect(dialog.getByRole("listitem")).toHaveCount(1);
  await expect(dialog.getByText("Mina Park")).toBeVisible();
  await expect(
    dialog.getByRole("link", { name: "Read the reason" }),
  ).toHaveAttribute("href", "/slop-reasons");
});
