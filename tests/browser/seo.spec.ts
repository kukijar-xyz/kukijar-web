import { expect, test } from "@playwright/test";

test("crawlers reach the upstream robots file and sitemap", async ({
  request,
  baseURL,
}) => {
  const robots = await request.get("/robots.txt");
  expect(robots.headers()["content-type"]).toContain("text/plain");
  expect(await robots.text()).toContain("Sitemap: " + baseURL + "/sitemap.xml");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.headers()["content-type"]).toContain("application/xml");
  expect(await sitemap.text()).toContain("<loc>" + baseURL + "/</loc>");
});

test.describe("server-rendered previews", () => {
  test.use({ javaScriptEnabled: false });

  test("public previews use the frontend origin and clean canonical URLs", async ({
    page,
    baseURL,
  }) => {
    await page.goto("/");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      baseURL + "/static/img/og-home.png",
    );
    await page.goto("/p/post-1?source=feed");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      baseURL + "/p/post-1",
    );
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
      "content",
      "article",
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      baseURL + "/og/p/post-1.png",
    );
    await expect(page.locator('link[rel="alternate"]')).toHaveAttribute(
      "href",
      baseURL + "/@tom/learning-topology/rss.xml",
    );
  });

  test("search stays out of the index", async ({ page }) => {
    await page.goto("/search?q=math");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
  });
});

test("client navigation keeps data request suffixes out of canonical links", async ({
  page,
  baseURL,
}) => {
  await page.goto("/");
  await page.locator('a[href="/explore"]:visible').first().click();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    baseURL + "/explore",
  );
});
