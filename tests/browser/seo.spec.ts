import { expect, test } from "@playwright/test";

test("crawlers reach frontend robots rules and sitemap", async ({ request, baseURL }) => {
    const robots = await request.get("/robots.txt");

    expect(robots.headers()["content-type"]).toContain("text/plain");
    const rules = await robots.text();

    expect(rules).toContain("Disallow: /settings/");
    expect(rules).toContain("Sitemap: " + baseURL + "/sitemap.xml");

    const bing = await request.get("/BingSiteAuth.xml");

    expect(bing.headers()["content-type"]).toContain("xml");
    expect(await bing.text()).toContain("<user>07D581470670AB053CA0FD7C8D1763C1</user>");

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
            /\/og\/p\/post-1\.png\?v=[a-f0-9]{16}$/,
        );

        await expect(page.locator('link[rel="alternate"]')).toHaveAttribute(
            "href",
            baseURL + "/@tom/learning-topology/rss.xml",
        );
    });

    test("public book club links share the same PNG on Open Graph and Twitter", async ({
        page,
        request,
        baseURL,
    }) => {
        await page.goto("/reads/thinking-in-systems");
        const image = await page.locator('meta[property="og:image"]').getAttribute("content");

        expect(image).toMatch(/\/og\/reads\/thinking-in-systems\.png\?v=[a-f0-9]{16}$/);
        expect(new URL(image!).origin).toBe(baseURL);
        await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", image!);
        const response = await request.get(image!);

        expect(response.headers()["content-type"]).toBe("image/png");
        const png = await response.body();

        expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
        expect((await request.get("/og/reads/missing.png")).status()).toBe(404);
        expect((await request.get("/og/reads/thinking-in-systems.jpg")).status()).toBe(404);
    });

    test("metadata describes each public page", async ({ page }) => {
        await page.goto("/");

        await expect(page.locator('meta[name="msvalidate.01"]')).toHaveAttribute(
            "content",
            "07D581470670AB053CA0FD7C8D1763C1",
        );

        await expect(page.locator('meta[property="og:image:width"]')).toHaveAttribute(
            "content",
            "1200",
        );

        await expect(page.locator('meta[property="og:image:height"]')).toHaveAttribute(
            "content",
            "630",
        );

        await page.goto("/@tom");
        await expect(page).toHaveTitle("Tomás Ruiz (@tom) · kukijar");
        await page.goto("/@tom/learning-topology");
        await expect(page).toHaveTitle("Learning topology · Tomás Ruiz · kukijar");
        await page.goto("/t/math");

        await expect(page.locator('meta[name="description"]')).toHaveAttribute(
            "content",
            "People learning Mathematics in public on kukijar.",
        );
    });

    test("invite previews stay out of search results", async ({ page, baseURL }) => {
        await page.goto("/invite/example?source=share");
        await expect(page).toHaveTitle("Tomás Ruiz invited you to post on kukijar");

        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
            "href",
            baseURL + "/invite/example",
        );

        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");

        await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
            "content",
            /Come read together.*Learning topology.*2 January/,
        );

        await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
            "content",
            baseURL + "/static/img/kuki.svg",
        );

        await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
            "content",
            "summary",
        );
    });

    test("public pages respect the API indexing decision without signing in", async ({ page }) => {
        for (const path of [
            "/@ada",
            "/@ada/learning-topology",
            "/@ada/learning-topology/roadmap",
            "/p/blocks",
        ]) {
            const response = await page.goto(path);

            expect(response?.status(), path).toBe(200);
            await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
            await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", page.url());
        }

        for (const path of [
            "/@tom",
            "/@tom/learning-topology",
            "/@tom/learning-topology/roadmap",
            "/p/post-1",
        ]) {
            const response = await page.goto(path);

            expect(response?.status(), path).toBe(200);
            await expect(page.locator('meta[name="robots"][content="noindex"]')).toHaveCount(0);
        }
    });

    test("search stays out of the index", async ({ page }) => {
        await page.goto("/search?q=math");
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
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

test("public share cards are PNGs with version-aware caching", async ({ request }) => {
    const response = await request.get("/og/p/post-1.png", {
        headers: { cookie: "kk_at=fixture-session" },
    });

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toBe("image/png");
    expect(response.headers()["cache-control"]).toBe("public, max-age=3600");
    const png = await response.body();
    const requests = await (await request.get("http://127.0.0.1:9298/__requests")).json();
    const lookup = requests.at(-1);

    expect(lookup.path).toBe("/api/v1/posts/post-1");
    expect(lookup.authorization).toBeUndefined();
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);

    const html = await (await request.get("/p/post-1")).text();
    const image = html.match(/property="og:image" content="[^"]*(\/og\/p\/[^"]+)"/)![1];
    const versioned = await request.get(image.replaceAll("&amp;", "&"));

    expect(versioned.headers()["cache-control"]).toBe("public, max-age=31536000, immutable");
    const stale = await request.get("/og/p/post-1.png?v=old");

    expect(stale.headers()["cache-control"]).toBe("public, max-age=3600");
    expect((await request.get("/og/p/post-1.jpg")).status()).toBe(404);
});

test("permanent redirects preserve query strings", async ({ request }) => {
    for (const [from, to] of [
        ["/p/legacy-id?src=feed", "/p/post-1?src=feed"],
        ["/explore?q=topology&sort=new", "/search?q=topology&sort=new"],
    ]) {
        const response = await request.get(from, { maxRedirects: 0 });

        expect(response.status()).toBe(301);
        expect(response.headers().location).toBe(to);
    }
});

test("existing RSS links reach the API feed", async ({ request }) => {
    const feed = await request.get("/@tom/learning-topology/rss.xml");

    expect(feed.status()).toBe(200);
    expect(feed.headers()["content-type"]).toContain("application/rss+xml");
    expect(await feed.text()).toContain("<title>Learning topology</title>");
});
