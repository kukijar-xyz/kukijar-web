import { expect, test } from "@playwright/test";

test("first load renders HTML and navigation keeps the document without a loading bar", async ({
  page,
}) => {
  await page
    .context()
    .addCookies([
      { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
    ]);

  const response = await page.goto("/", { waitUntil: "networkidle" });
  expect(await response!.text()).toMatch(
    /<h1[^>]*>Learn and build in public\.<\/h1>/,
  );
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
  await page
    .getByRole("link", { name: "Explore", exact: true })
    .first()
    .click();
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
    await expect(page.getByText("Creating link…")).toBeVisible();
  } finally {
    release();
  }
  await expect(page.getByRole("alert")).toContainText("Please retry.");
  await expect(submit).toBeEnabled();
});
