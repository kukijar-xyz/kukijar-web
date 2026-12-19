import { expect, test } from "@playwright/test";

test("only chapters with kukis show a count badge", async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);

    await page.goto("/reads/thinking-in-systems");

    const chapter = (name: string) => page.getByRole("link", { name });

    await expect(chapter("The Basics")).toBeVisible();
    await expect(chapter("The Basics").locator("strong")).toHaveCount(0);
    await expect(chapter("Why Systems Work So Well")).toContainText("🍪 1 kuki");
    await expect(chapter("Why Systems Surprise Us")).toContainText("Opens");
});

for (const width of [390, 1280]) {
    test(
        "Start a read preserves edits and submits ordered chapters at " + width + "px",
        async ({ page }) => {
            const url = "http://127.0.0.1:5178";

            await page.context().addCookies([
                { name: "kk_at", value: "fixture-session", url },
                { name: "kk_notice", value: "1", url },
            ]);

            await page.setViewportSize({ width, height: 844 });

            await page.route("**/books/9781603580557", (route) =>
                route.fulfill({
                    json: {
                        isbn: "9781603580557",
                        title: "Thinking in Systems",
                        authors: "Donella Meadows",
                        chapters: ["The Basics", "Leverage Points"],
                        cover_url: "/static/img/og-home.png",
                    },
                }),
            );

            const coverCopy = page.waitForRequest("**/uploads");

            await page.route("**/uploads", (route) =>
                route.fulfill({
                    json: { path: "covers/u1/book.jpg", width: 400, height: 600 },
                }),
            );

            await page.goto("/reads/new");
            const cover = page.locator("#cover");

            await cover.setInputFiles({
                name: "large.png",
                mimeType: "image/png",
                buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
            });

            await expect(
                page.locator(".error-toast").getByText("Choose a cover up to 5 MB."),
            ).toBeVisible();

            await expect(cover).toHaveValue("");
            await page.getByRole("button", { name: "Dismiss error" }).click();

            await page.getByLabel("Title", { exact: true }).fill("My edition");
            await page.getByLabel("ISBN").fill("978-1603580557");
            await page.getByRole("button", { name: "Look up" }).click();

            await expect(page.getByLabel("Chapter 2", { exact: true })).toHaveValue(
                "Leverage Points",
            );

            await expect(page.getByLabel("Title", { exact: true })).toHaveValue("My edition");
            await page.getByLabel("Starts", { exact: true }).fill("2030-01-11");
            await page.getByText("Every 2 weeks", { exact: true }).click();

            await expect(
                page.getByText(/chapter 2 opens Jan 25[.] The read ends Feb 8/),
            ).toBeVisible();

            await page.getByLabel("Your track name").fill("Reading together");
            await page.getByLabel("Add a topic").fill("Systems");

            await page.route("**/api/v1/reads", (route) =>
                route.fulfill({
                    status: 422,
                    json: {
                        error: {
                            field: "track_name",
                            message: "Choose a different track name.",
                        },
                    },
                }),
            );

            const request = page.waitForRequest(
                (r) => r.url().endsWith("/api/v1/reads") && r.method() === "POST",
            );

            await page
                .getByRole("button", {
                    name: width === 390 ? "Start" : "Start the read",
                    exact: true,
                })
                .click();

            const submitted = await request;

            const form = await new Request(submitted.url(), {
                method: "POST",
                headers: { "content-type": submitted.headers()["content-type"] },
                body: submitted.postData(),
            }).formData();

            expect(form.getAll("chapters")).toEqual(["The Basics", "Leverage Points"]);
            expect(form.getAll("topics")).toEqual(["Systems"]);
            expect(form.get("pace_days")).toBe("14");

            expect((await coverCopy).postDataJSON()).toEqual({
                isbn: "9781603580557",
            });

            expect(form.get("cover_path")).toBe("covers/u1/book.jpg");
            expect(form.get("cover")).toBeNull();

            await expect(
                page.locator(".error-toast").getByText("Choose a different track name."),
            ).toBeVisible();

            await expect(page.getByLabel("Your track name")).toBeFocused();
            await expect(page.getByLabel("Chapter 1", { exact: true })).toHaveValue("The Basics");
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
        },
    );
}

test("mobile host decisions share a row and retain full touch targets", async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/reads/thinking-in-systems?host=requests");
    const request = page.locator(".host-list article").first();

    await expect(request.getByRole("heading", { name: "Their answer" })).toBeVisible();
    const approve = await request.getByRole("button", { name: "Approve" }).boundingBox();
    const decline = await request.getByRole("button", { name: "Decline" }).boundingBox();

    expect(approve?.height).toBe(48);

    expect(decline).toMatchObject({
        width: approve?.width,
        height: 48,
        y: approve?.y,
    });

    expect(approve?.width).toBeGreaterThan(150);
});

test("ending a read uses a mobile sheet and returns focus on cancel", async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/reads/thinking-in-systems?host=requests");
    const trigger = page.getByRole("button", { name: "End the read…" });

    await trigger.click();
    const dialog = page.getByRole("alertdialog");

    await expect(dialog).toHaveCSS("bottom", "0px");

    await expect(dialog.getByRole("button", { name: "End the read", exact: true })).toHaveCSS(
        "height",
        "48px",
    );

    await dialog.getByRole("button", { name: "Keep reading" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
});

test("mobile host keeps the chapter count beside Add chapter", async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/reads/thinking-in-systems/chapters/edit");

    const remove = page.getByRole("button", { name: /Remove chapter/ }).first();

    await expect(remove).toHaveCSS("width", "44px");
    await expect(remove).toHaveCSS("height", "44px");

    const add = page.getByRole("button", { name: "Add chapter" });
    const count = page.getByText(/chapters · up to 40/);

    await expect(add).toBeVisible();
    await expect(count).toBeVisible();
    const button = await add.boundingBox();
    const label = await count.boundingBox();

    expect(label!.x).toBeGreaterThanOrEqual(button!.x + button!.width);
    expect(label!.y).toBeGreaterThanOrEqual(button!.y);
    expect(label!.y + label!.height).toBeLessThanOrEqual(button!.y + button!.height);
});
