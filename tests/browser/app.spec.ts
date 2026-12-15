import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for (const width of [390, 1280])
  for (const theme of ["light", "dark"] as const) {
    test(`public feed ${width}px ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 960 });
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/");
      await expect(
        page.getByRole("heading", { name: "Learn and build in public." }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: "A different way to see a circle" }),
      ).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations).toEqual([]);
      await page.screenshot({
        path: `test-results/feed-${width}-${theme}.png`,
        fullPage: true,
      });
    });
  }
test("plain reading works without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/explore");
  await expect(
    page.getByRole("link", { name: "Learning topology", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Learning topology", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Learning topology" }),
  ).toBeVisible();
  await context.close();
});
test("mutations stay server-side and reject foreign origins", async ({
  page,
  request,
}) => {
  await page.context().addCookies([
    {
      name: "kk_at",
      value: "fixture-session",
      url: "http://127.0.0.1:5178",
      httpOnly: true,
    },
    { name: "tz", value: "Asia%2FBaku", url: "http://127.0.0.1:5178" },
  ]);
  const direct: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/v1/")) direct.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Save kuki" }).click();
  await expect
    .poll(async () =>
      (
        await (await request.get("http://127.0.0.1:9198/__requests")).json()
      ).some(
        (r: { path: string; method: string }) =>
          r.path === "/api/v1/posts/post-1/save" && r.method === "PUT",
      ),
    )
    .toBe(true);
  expect(direct).toEqual([]);
  expect(await page.content()).not.toContain("fixture-session");
  const rejected = await request.post("/p/post-1/social", {
    headers: { Origin: "https://evil.test", Cookie: "kk_at=fixture-session" },
    form: { intent: "save" },
  });
  expect(rejected.status()).toBe(403);
});
