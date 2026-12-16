import { expect, test } from "@playwright/test";

test("crawlers reach frontend robots rules and sitemap", async ({
  request,
  baseURL,
}) => {
  const robots = await request.get("/robots.txt");
  expect(robots.headers()["content-type"]).toContain("text/plain");
  const rules = await robots.text();
  expect(rules).toContain("Disallow: /settings/");
  expect(rules).toContain("Sitemap: " + baseURL + "/sitemap.xml");

  const bing = await request.get("/BingSiteAuth.xml");
  expect(bing.headers()["content-type"]).toContain("xml");
  expect(await bing.text()).toContain(
    "<user>07D581470670AB053CA0FD7C8D1763C1</user>",
  );

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.headers()["content-type"]).toContain("application/xml");
  const xml = await sitemap.text();
  expect(xml.match(/<loc>.*?<\/loc>/g)).toEqual([
    `<loc>${baseURL}/</loc>`,
    `<loc>${baseURL}/explore</loc>`,
    `<loc>${baseURL}/rules</loc>`,
    `<loc>${baseURL}/privacy</loc>`,
  ]);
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
