import { expect, test } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  const url = "http://127.0.0.1:5178";
  await page.context().addCookies([
    { name: "kk_at", value: "fixture-session", url },
    { name: "kk_notice", value: "1", url },
  ]);
});

test("new track checks its link and submits up to three topics", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/v1/slugs/*", (route) =>
    route.fulfill({
      json: { available: !route.request().url().endsWith("/taken") },
    }),
  );
  await page.goto("/tracks/new");
  const title = page.getByLabel("What are you learning or building?");
  await title.fill("Taken");
  const submit = page.getByRole("button", { name: "Create", exact: true });
  await expect(page.getByText("This link is already taken.")).toBeVisible();
  await expect(submit).toBeDisabled();
  await title.fill("My track");
  await expect(page.locator("#slug")).toHaveValue("my-track");
  await expect(page.getByText("Fixed once created.")).toBeVisible();
  const input = page
    .getByRole("textbox", { name: "Add a topic" })
    .or(page.getByRole("combobox", { name: "Add a topic" }));
  for (const topic of ["Algorithms", "Graphs", "Geometry"]) {
    await input.fill(topic);
    await input.press("Enter");
  }
  await expect(input).toHaveCount(0);
  await page.getByRole("button", { name: "Remove Graphs" }).click();
  await input.fill("Math");
  await page.route("**/api/v1/tracks", (route) =>
    route.fulfill({ json: { id: "new", slug: "my-track" } }),
  );
  const create = page.waitForRequest(
    (r) => r.method() === "POST" && r.url().endsWith("/api/v1/tracks"),
  );
  await submit.click();
  expect((await create).postDataJSON()).toEqual({
    slug: "my-track",
    title: "My track",
    description: "",
    topics: ["Algorithms", "Geometry", "Math"],
  });
  await expect(page).toHaveURL(/\/@ada\/my-track$/);
});

test("renaming keeps the existing track link and updates the preview", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/tracks/track-1/edit");
  await page
    .getByLabel("What are you learning or building?")
    .fill("Learning topology II");
  await expect(page.locator("#slug")).not.toBeEditable();
  await expect(
    page.getByRole("complementary", { name: "Preview and tips" }),
  ).toContainText("Learning topology II");
  await page.route("**/api/v1/tracks/track-1", (r) =>
    r.fulfill({ json: { slug: "learning-topology" } }),
  );
  const update = page.waitForRequest(
    (r) => r.method() === "PUT" && r.url().endsWith("/api/v1/tracks/track-1"),
  );
  await page.getByRole("button", { name: "Save changes" }).click();
  expect((await update).postDataJSON()).not.toHaveProperty("slug");
  await expect(page).toHaveURL(/\/@ada\/learning-topology$/);
});
