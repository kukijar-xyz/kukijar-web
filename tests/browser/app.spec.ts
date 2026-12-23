import { test, expect } from "@playwright/test";
import { renderReference } from "./design-reference";
import AxeBuilder from "@axe-core/playwright";

for (const width of [390, 1280]) {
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
                await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            ).toBe(true);

            if (width === 390) {
                await expect(page.getByRole("banner")).toHaveCSS("height", "57px");
                const actions = page.locator(".post-actions-row").first();
                const save = await actions.getByLabel("Save kuki").boundingBox();
                const share = await actions.getByLabel("Share").boundingBox();

                expect(save?.height).toBe(44);
                expect(share?.y).toBe(save?.y);
            }

            const axe = await new AxeBuilder({ page }).analyze();

            expect(axe.violations).toEqual([]);

            await page.screenshot({
                path: `test-results/feed-${width}-${theme}.png`,
                fullPage: true,
            });
        });
    }
}

test("plain reading works without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();

    await page.goto("/explore");
    await expect(page.getByRole("link", { name: "Learning topology", exact: true })).toBeVisible();
    await page.getByRole("link", { name: "Learning topology", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Learning topology" })).toBeVisible();
    await context.close();
});

test("buttons call their exact API while credentials stay server-side", async ({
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
        if (r.url().includes("/api/v1/")) {
            direct.push(r.url());
        }
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Save kuki" }).click();

    await expect
        .poll(async () =>
            (await (await request.get("http://127.0.0.1:9298/__requests")).json()).some(
                (r: { path: string; method: string }) =>
                    r.path === "/api/v1/posts/post-1/save" && r.method === "PUT",
            ),
        )
        .toBe(true);

    expect(direct).toEqual(["http://127.0.0.1:5178/api/v1/posts/post-1/save"]);
    expect(await page.content()).not.toContain("fixture-session");

    const rejected = await request.put("/api/v1/posts/post-1/save", {
        headers: { Origin: "https://evil.test", Cookie: "kk_at=fixture-session" },
    });

    expect(rejected.status()).toBe(403);
});

test("failed saves show an error, prevent double submits, and can be retried", async ({ page }) => {
    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-session",
            url: "http://127.0.0.1:5178",
            httpOnly: true,
        },
        { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
    ]);

    let calls = 0;
    let release: () => void = () => {};

    const waiting = new Promise<void>((resolve) => {
        release = resolve;
    });

    await page.route("**/api/v1/posts/post-1/save", async (route) => {
        calls++;
        await waiting;

        await route.fulfill({
            status: 503,
            contentType: "application/json",
            body: JSON.stringify({
                error: { message: "Saving is temporarily unavailable." },
            }),
        });
    });

    await page.goto("/");
    const button = page.getByRole("button", { name: "Save kuki" });

    await button.click();

    const optimistic = page.getByRole("button", {
        name: "Saved kuki, remove from saved",
        exact: true,
    });

    await expect(optimistic).toBeDisabled();
    await expect(optimistic).toHaveAttribute("aria-pressed", "true");
    await expect(optimistic).toHaveText("Saved");
    expect(calls).toBe(1);
    release();
    await expect(page.locator(".error-toast")).toContainText("Saving is temporarily unavailable.");
    await expect(button).toBeEnabled();
    await button.click();
    await expect.poll(() => calls).toBe(2);
});

test("profile validation keeps entered values and focuses the invalid field", async ({ page }) => {
    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-session",
            url: "http://127.0.0.1:5178",
            httpOnly: true,
        },
        { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
    ]);

    await page.route("**/api/v1/me", (route) =>
        route.fulfill({
            status: 422,
            contentType: "application/json",
            body: JSON.stringify({
                error: {
                    message: "That name is not available.",
                    field: "display_name",
                },
            }),
        }),
    );

    await page.goto("/settings/profile");
    await page.getByLabel("Display name", { exact: true }).fill("My edited name");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.locator(".error-toast")).toContainText("That name is not available.");
    await expect(page.getByLabel("Display name", { exact: true })).toHaveValue("My edited name");
    await expect(page.getByLabel("Display name", { exact: true })).toBeFocused();
});

for (const [size, width, height] of [
    ["desktop", 1280, 1000],
    ["mobile", 390, 844],
] as const) {
    for (const theme of ["light", "dark"] as const) {
        test(`cookie notice matches supplied ${size} ${theme} artboard`, async ({
            page,
        }, testInfo) => {
            await page.setViewportSize({ width, height });
            await page.emulateMedia({ colorScheme: theme });
            await page.goto("/");
            await renderReference(page, testInfo, `cookie-${size}-${theme}`);
            const notice = page.getByRole("region", { name: "We use cookies" });

            await expect(notice).toBeVisible();

            await expect(notice).toHaveScreenshot(`cookie-${size}-${theme}.png`, {
                maxDiffPixels: 0,
                stylePath: "tests/visual/isolate-cookie.css",
            });

            const bounds = await notice.boundingBox();

            expect(bounds?.x).toBe(size === "mobile" ? 12 : 24);

            expect(Math.round(height - bounds!.y - bounds!.height)).toBe(
                size === "mobile" ? 12 : 24,
            );

            await notice.getByRole("button", { name: "OK, got it" }).click();
            await expect(notice).not.toBeVisible();
            await page.reload();
            await expect(notice).not.toBeVisible();
        });
    }
}

for (const [size, width, height] of [
    ["desktop", 1280, 1000],
    ["mobile", 390, 844],
] as const) {
    for (const theme of ["light", "dark"] as const) {
        test(`welcome card matches supplied ${size} ${theme} artboard`, async ({
            page,
        }, testInfo) => {
            await page.setViewportSize({ width, height });
            await page.emulateMedia({ colorScheme: theme });
            await page.goto("/");
            await renderReference(page, testInfo, `welcome-${size}-${theme}`);

            await expect(page.locator(".feed-welcome")).toHaveScreenshot(
                `welcome-${size}-${theme}.png`,
                { maxDiffPixels: 0 },
            );
        });
    }
}

test("appearance calls PATCH directly and rolls back after a failed save", async ({ page }) => {
    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-session",
            url: "http://127.0.0.1:5178",
            httpOnly: true,
        },
        { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
    ]);

    await page.emulateMedia({ colorScheme: "light" });
    let release: () => void = () => {};

    const waiting = new Promise<void>((resolve) => {
        release = resolve;
    });

    let body: unknown;

    await page.route("**/api/v1/me", async (route) => {
        expect(route.request().method()).toBe("PATCH");
        body = route.request().postDataJSON();
        await waiting;

        await route.fulfill({
            status: 503,
            contentType: "application/json",
            body: JSON.stringify({
                error: { message: "Appearance could not be saved." },
            }),
        });
    });

    await page.goto("/settings/profile");
    await page.getByRole("radio", { name: "Dark", exact: false }).check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("radio", { name: "Light", exact: false })).toBeDisabled();
    expect(body).toEqual({ theme: "dark" });
    release();
    await expect(page.locator(".error-toast")).toContainText("Appearance could not be saved.");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.getByRole("radio", { name: "System", exact: false })).toBeChecked();
});

test("an invalid profile picture is rejected without uploading or clearing edits", async ({
    page,
}) => {
    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-session",
            url: "http://127.0.0.1:5178",
            httpOnly: true,
        },
        { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
    ]);

    const uploads: string[] = [];

    page.on("request", (request) => {
        if (request.url().endsWith("/api/v1/me/avatar")) {
            uploads.push(request.url());
        }
    });

    await page.goto("/settings/profile");
    await page.getByLabel("Display name", { exact: true }).fill("Unsaved name");

    await page.getByLabel("Upload photo", { exact: true }).setInputFiles({
        name: "notes.txt",
        mimeType: "text/plain",
        buffer: Buffer.from("not a picture"),
    });

    await expect(page.locator(".error-toast")).toContainText(
        "That file type isn’t supported. Use a JPEG, PNG or WebP image.",
    );

    await expect(page.getByLabel("Display name", { exact: true })).toHaveValue("Unsaved name");
    expect(uploads).toEqual([]);
});

for (const [size, width, height] of [
    ["desktop", 1280, 1700],
    ["mobile", 390, 1420],
] as const) {
    for (const theme of ["light", "dark"] as const) {
        test(`appearance matches supplied ${size} ${theme} artboard`, async ({
            page,
        }, testInfo) => {
            await page.context().addCookies([
                {
                    name: "kk_at",
                    value: theme === "dark" ? "fixture-dark-session" : "fixture-session",
                    url: "http://127.0.0.1:5178",
                    httpOnly: true,
                },
                { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
            ]);

            await page.setViewportSize({ width, height });
            await page.emulateMedia({ colorScheme: theme });
            await page.goto("/settings/profile");
            await renderReference(page, testInfo, `appearance-${size}-${theme}`);

            await expect(page.locator(".appearance-panel")).toHaveScreenshot(
                `appearance-${size}-${theme}.png`,
                { maxDiffPixels: 0, stylePath: "tests/visual/isolate-appearance.css" },
            );
        });
    }
}

test("system theme follows the device while an explicit preference stays fixed", async ({
    page,
}) => {
    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-session",
            url: "http://127.0.0.1:5178",
            httpOnly: true,
        },
        { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
    ]);

    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/settings/profile");
    await expect(page.getByRole("radio", { name: "System", exact: false })).toBeChecked();
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.route("**/api/v1/me", (route) =>
        route.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
    );

    await page.getByRole("radio", { name: "Light", exact: false }).check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.getByRole("radio", { name: "Light", exact: false })).toBeEnabled();
    await page.emulateMedia({ colorScheme: "light" });
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.getByRole("radio", { name: "System", exact: false }).check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("reaction tray supports keyboard selection, cancellation and direct requests", async ({
    page,
}) => {
    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-session",
            httpOnly: true,
            url: "http://127.0.0.1:5178",
        },
        { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
    ]);

    await page.goto("/");
    const trigger = page.getByRole("button", { name: "React", exact: true });
    const tray = page.getByRole("menu", { name: "React" });

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(tray).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await trigger.click();
    await page.getByRole("menuitem", { name: "Slop" }).click();
    await expect(page.getByRole("button", { name: "Send", exact: true })).toBeDisabled();
    await page.getByRole("button", { name: "Cancel reaction" }).click();
    await trigger.click();

    const put = page.waitForRequest(
        (r) => r.method() === "PUT" && r.url().endsWith("/api/v1/posts/post-1/reaction"),
    );

    await page.getByRole("menuitem", { name: "Insightful" }).click();
    expect((await put).postDataJSON()).toEqual({ kind: "insight", reason: "" });
    await expect(tray).not.toBeVisible();
});

for (const reducedMotion of ["no-preference", "reduce"] as const) {
    test(`animated dialogs retain keyboard focus and close cleanly (${reducedMotion})`, async ({
        page,
    }) => {
        await page.emulateMedia({ reducedMotion });

        await page.context().addCookies([
            {
                name: "kk_at",
                value: "fixture-session",
                url: "http://127.0.0.1:5178",
                httpOnly: true,
            },
            { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
        ]);

        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto("/notifications");

        const trigger = page.getByRole("button", {
            name: "Notification settings",
            exact: true,
        });

        const dialog = page.getByRole("dialog", { name: "Notification settings" });

        for (let attempt = 0; attempt < 2; attempt++) {
            await trigger.click();
            await expect(dialog).toBeVisible();

            if (reducedMotion === "reduce") {
                await expect(dialog).toHaveCSS("transform", "none");
            }

            await expect(
                dialog.getByRole("switch", { name: "Reactions to my kukis" }),
            ).toBeFocused();

            await page.keyboard.press("Tab");

            expect(
                await dialog.evaluate((element) => element.contains(document.activeElement)),
            ).toBe(true);

            await page.keyboard.press("Escape");
            await expect(dialog).not.toBeVisible();
            await expect(trigger).toBeFocused();
        }

        await expect(page.locator("body")).not.toHaveCSS("pointer-events", "none");
    });
}

for (const [size, width] of [
    ["desktop", 1280],
    ["mobile", 390],
] as const) {
    for (const theme of ["light", "dark"] as const) {
        test(`new track prompt matches supplied ${size} ${theme} artboard`, async ({
            page,
        }, testInfo) => {
            const url = "http://127.0.0.1:5178";

            await page.context().addCookies([
                {
                    name: "kk_at",
                    value: theme === "dark" ? "fixture-dark-session" : "fixture-session",
                    url,
                    httpOnly: true,
                },
                { name: "kk_notice", value: "1", url },
            ]);

            await page.setViewportSize({ width, height: 844 });
            await page.emulateMedia({ colorScheme: theme });
            await page.goto("/");
            const name = `prompt-${size}-${theme}` as const;

            await renderReference(page, testInfo, name);
            const prompt = page.locator(".feed-prompt");

            await expect(prompt).toHaveScreenshot(name + ".png", {
                maxDiffPixels: 0,
                threshold: 0,
            });

            const request = page.waitForRequest(
                (r) => r.method() === "POST" && r.url().endsWith("/api/v1/follow-prompts/cuda"),
            );

            await prompt.getByRole("button", { name: /^Add/ }).click();
            expect((await request).postDataJSON()).toEqual({ add: true });
        });
    }
}

test("API code blocks copy plain text and keep invalid diagrams readable", async ({
    page,
    context,
}) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/p/blocks");
    const code = page.locator('.code[data-lang="python"]');

    await expect(code.locator(".code-toolbar")).toContainText("python");
    await code.getByRole("button", { name: "Copy code" }).click();
    await expect(code).toContainText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("value = 42");
    const diagrams = page.locator('.code[data-lang="mermaid"]');

    await expect(diagrams.first().getByRole("img")).toBeVisible();
    await expect(diagrams.first().locator("pre")).toBeHidden();
    await expect(diagrams.last().locator("pre")).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(code.locator(".code-toolbar")).toBeHidden();
    await expect(code.locator("pre")).toBeVisible();
});

test("mobile reader uses the article header and keeps actions in the page", async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_notice", value: "1", url },
        { name: "kk_at", value: "fixture-session", url },
    ]);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/p/blocks");
    await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
    await expect(page.locator(".reader article")).toHaveCSS("width", "390px");
    await expect(page.locator(".reader-chunks section")).toHaveCount(3);
    await expect(page.locator(".post-actions")).toHaveCSS("position", "relative");
    await expect(page.locator(".post-actions")).toHaveCSS("border-bottom-width", "8px");

    const follow = page.waitForRequest(
        (r) => r.method() === "PUT" && r.url().endsWith("/api/v1/tracks/track-1/follow"),
    );

    await page.getByRole("button", { name: "Follow", exact: true }).click();
    await follow;
    await page.goto("/p/post-1");
    await page.getByRole("button", { name: "More kuki options" }).click();
    await expect(page.getByRole("menuitem", { name: "Edit kuki" })).toBeVisible();
    await page.getByRole("menuitem", { name: "Delete kuki" }).click();
    await expect(page).toHaveURL(/\/p\/post-1\/delete$/);
});

test("notification switches save immediately and restore the last saved value on failure", async ({
    page,
}) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);

    await page.goto("/notifications");
    const followers = page.getByRole("switch", { name: "New followers" });

    await expect(page.getByRole("switch")).toHaveCount(5);

    const thumbOffset = () =>
        followers.evaluate((button) => {
            const thumb = button.querySelector("span")!;

            return Math.round(
                thumb.getBoundingClientRect().left - button.getBoundingClientRect().left,
            );
        });

    await expect.poll(thumbOffset).toBe(21);

    await expect(
        page.getByText("When someone follows one of your tracks or all of them.").first(),
    ).toBeVisible();

    const endpoint = "**/api/v1/notifications/settings";

    await page.route(endpoint, async (route) => {
        expect(route.request().method()).toBe("PATCH");
        expect(route.request().postDataJSON()).toEqual({ follows: false });

        await route.fulfill({
            json: { reactions: true, follows: false, new_tracks: true, book_clubs: true },
        });
    });

    await followers.click();
    await expect(followers).not.toBeChecked();
    await expect(followers).toBeEnabled();
    await expect(page.locator(".notice-settings [role=status], .error-toast")).toHaveCount(0);
    await expect.poll(thumbOffset).toBe(3);

    await page.route(endpoint, (route) =>
        route.fulfill({ status: 503, json: { error: { message: "Try again." } } }),
    );

    await followers.click();
    await expect(page.locator(".error-toast")).toContainText("Try again.");
    await expect(followers).not.toBeChecked();
    await expect.poll(thumbOffset).toBe(3);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Notification settings" }).click();

    await expect(
        page.getByRole("dialog").getByRole("switch", { name: "New followers" }),
    ).not.toBeChecked();

    await expect(page.locator(".error-toast")).toHaveCount(1);
    await page.getByRole("button", { name: "Done" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
});

test("show older appends the next notifications page without a URL cursor", async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);

    await page.goto("/notifications");
    const rows = page.locator(".notifications-page li");

    await expect(rows).toHaveCount(1);
    let fail = true;

    await page.route("**/api/v1/notifications?cursor=older", (route) => {
        if (fail) {
            fail = false;

            return route.fulfill({ status: 503, json: { error: { message: "x" } } });
        }

        return route.fallback();
    });

    await page.getByRole("button", { name: "Show older" }).click();
    await expect(page.getByRole("alert")).toHaveText("Couldn’t load older notifications");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText("You’re now");
    await expect(rows.last()).toContainText("accepted your invite");
    await expect(rows.last()).toBeFocused();
    await expect(page.getByRole("button", { name: "Show older" })).toHaveCount(0);
    expect(page.url()).toBe(url + "/notifications");
});

test("the feed appends older kukis on scroll without a URL cursor", async ({ page }) => {
    let fail = true;

    await page.route("**/api/v1/feed/public?cursor=older", (route) => {
        if (fail) {
            fail = false;

            return route.fulfill({ status: 503, json: { error: { message: "x" } } });
        }

        return route.fallback();
    });

    await page.goto("/");
    const cards = page.locator(".post-card");

    await expect(page.getByRole("alert")).toHaveText("Couldn’t load older kukis");
    await expect(cards).toHaveCount(1);
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(cards).toHaveCount(2);
    await expect(cards.last()).toContainText("An older kuki");
    await expect(page.getByText(/Newest first, from every topic/)).toBeAttached();
    expect(new URL(page.url()).search).toBe("");
});

for (const width of [390, 1280]) {
    test(
        "signed-in pages have accessible names, headings and landmarks at " + width + "px",
        async ({ page }) => {
            await page.context().addCookies([
                {
                    name: "kk_at",
                    value: "fixture-session",
                    url: "http://127.0.0.1:5178",
                    httpOnly: true,
                },
                { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
            ]);

            await page.setViewportSize({ width, height: 920 });

            for (const path of ["/", "/settings/profile", "/write"]) {
                await page.goto(path);

                await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveCount(
                    1,
                );

                await expect(page).toHaveTitle(/kukijar/i);
                const result = await new AxeBuilder({ page }).analyze();

                expect(result.violations, path).toEqual([]);
            }

            const title = page.getByRole("textbox", { name: "Title", exact: true });

            await page.keyboard.press("Tab");
            await title.focus();
            await expect(title).toHaveCSS("outline-style", "none");
        },
    );
}

test("the home logo lifts its lid and turns the cookie unless motion is reduced", async ({
    page,
}) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const brand = page.getByRole("link", { name: "kukijar home" });

    await expect(page.locator(".sidebar-brand")).toHaveCSS("overflow-y", "visible");
    const lid = brand.locator(".jar-lid");
    const cookie = brand.locator(".jar-cookie");

    await brand.hover();
    await expect(lid).not.toHaveCSS("transform", "none");
    await expect(cookie).not.toHaveCSS("transform", "none");
    await page.mouse.move(0, 0);
    await expect(lid).toHaveCSS("transform", "none");
    await expect(cookie).toHaveCSS("transform", "none");
    await page.setViewportSize({ width: 850, height: 800 });
    await expect(brand.locator(".brand-wordmark")).toBeHidden();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await brand.hover();
    await expect(lid).toHaveCSS("transform", "none");
    await expect(cookie).toHaveCSS("transform", "none");
});

test("navigation reuses the layout data until a change", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 960 });

    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-session",
            url: "http://127.0.0.1:5178",
            httpOnly: true,
        },
    ]);

    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const loads: string[] = [];

    page.on("request", (r) => {
        if (r.url().includes(".data")) {
            loads.push(new URL(r.url()).searchParams.get("_routes") || "all");
        }
    });

    await page.getByRole("link", { name: "Explore" }).first().click();
    await expect(page).toHaveURL(/\/explore$/);
    await page.waitForLoadState("networkidle");
    expect(loads.length).toBeGreaterThan(0);
    expect(loads.every((routes) => !routes.includes("routes/app/index"))).toBe(true);
    expect(loads).not.toContain("all");
});

test("sign out posts a document request and clears the session", async ({ page }) => {
    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-session",
            url: "http://127.0.0.1:5178",
            httpOnly: true,
        },
        { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
    ]);

    const posts: string[] = [];

    page.on("request", (request) => {
        if (request.method() === "POST") {
            posts.push(new URL(request.url()).pathname);
        }
    });

    await page.goto("/settings/profile");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login\?signedout=1$/);
    // A .data request fails React Router's origin check behind a TLS proxy.
    expect(posts).toEqual(["/logout"]);
    const cookies = await page.context().cookies();

    expect(cookies.find((cookie) => cookie.name === "kk_at")).toBeUndefined();
});

test("the login page shows an error toast only after a failed sign-in", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in to kukijar" })).toBeVisible();
    await expect(page.locator(".error-toast")).toHaveCount(0);
    await page.goto("/login?failed=1");
    await expect(page.locator(".error-toast")).toContainText("We couldn’t sign you in. Try again.");
});
