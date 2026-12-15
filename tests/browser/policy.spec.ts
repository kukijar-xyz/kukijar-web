import { test, expect } from "@playwright/test";

test("policy links retain their page through client navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/rules");
  await expect(
    page.getByRole("heading", { name: "House rules" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Privacy", exact: true })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "Privacy" })).toBeVisible();
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    /\/privacy$/,
  );
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "House rules" }),
  ).toBeVisible();
});
