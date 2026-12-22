import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);
});

test("new track checks its link and submits up to three topics", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    await page.route("**/api/v1/slugs/*", (route) =>
        route.fulfill({
            json: { available: !route.request().url().endsWith("/taken") },
        }),
    );

    await page.goto("/tracks/new");
    const title = page.getByLabel("What are you learning or building?");

    await expect(page.locator(".track-state-help")).toHaveCSS("text-transform", "none");

    await expect(page.locator(".track-topics > div")).toHaveCSS(
        "width",
        await title.evaluate((input) => getComputedStyle(input).width),
    );

    await title.fill("Taken");
    const submit = page.getByRole("button", { name: "Create", exact: true });

    await expect(
        page.locator(".error-toast").getByText("This link is already taken."),
    ).toBeVisible();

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

    // A new track must reach the layout data, so the composer can offer it.
    const layout = page.waitForRequest((r) => {
        const routes = new URL(r.url()).searchParams.get("_routes");

        return r.url().includes(".data") && (!routes || routes.includes("routes/app/index"));
    });

    await submit.click();

    expect((await create).postDataJSON()).toEqual({
        slug: "my-track",
        title: "My track",
        description: "",
        topics: ["Algorithms", "Geometry", "Math"],
    });

    await expect(page).toHaveURL(/\/@ada\/my-track$/);
    await layout;
});

test("renaming keeps the existing track link and updates the preview", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1000 });
    await page.goto("/tracks/track-1/edit");
    await page.getByLabel("What are you learning or building?").fill("Learning topology II");
    await expect(page.locator("#slug")).not.toBeEditable();

    await expect(page.getByRole("complementary", { name: "Preview and tips" })).toContainText(
        "Learning topology II",
    );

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

for (const width of [390, 1280]) {
    test(`Only owners can open and filter track followers at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        let requests = 0;

        await page.route("**/api/v1/tracks/track-1/followers", (route) => {
            requests++;

            return route.fulfill({
                json: {
                    total: 2,
                    all_tracks: 1,
                    people: [
                        { handle: "lee", name: "Lee", all_tracks: true },
                        { handle: "tom", name: "Tom", all_tracks: false },
                    ],
                },
            });
        });

        await page.goto("/@ada/learning-topology");
        const activeTab = page.locator(".track-header nav [aria-current]");

        await expect(activeTab).toHaveCSS("border-bottom-width", "2px");
        await expect(activeTab).not.toHaveCSS("border-bottom-color", "rgba(0, 0, 0, 0)");
        expect(requests).toBe(0);
        const followerButton = page.getByRole("button", { name: "2 followers" });

        await expect(followerButton).toBeVisible();

        await page
            .getByRole("navigation", { name: "Track sections" })
            .getByRole("link", { name: "Roadmap" })
            .click();

        await expect(page).toHaveURL(/\/roadmap$/);
        await followerButton.click();
        const dialog = page.getByRole("dialog");
        const followers = dialog.locator(".follower-list").getByRole("link");

        await expect(followers).toHaveCount(2);

        const navigation = dialog.getByRole("navigation", {
            name: "Mobile navigation",
        });

        await expect(navigation).toBeVisible({ visible: width === 390 });
        await dialog.getByRole("button", { name: /Only this track/ }).click();
        await expect(followers).toHaveCount(1);
        await dialog.getByRole("searchbox").fill("lee");
        await expect(dialog.getByText("No followers found.")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await page.goto("/@tom/learning-topology");
        await expect(page.locator(".track-followers")).toHaveCount(0);
        expect(requests).toBe(1);
    });
}

test("A reader can expand a step and open its kuki without owner actions", async ({ page }) => {
    await page.goto("/@tom/learning-topology/roadmap");
    await expect(page.locator(".track-followers")).toHaveCount(0);
    await expect(page.getByRole("progressbar")).toHaveAttribute("value", "0");
    await expect(page.getByText("Start with a circle.")).toBeVisible();
    await page.locator("summary").click();
    await expect(page.getByText("Start with a circle.")).toBeHidden();
    await page.locator("summary").click();
    await expect(page.getByRole("button", { name: /Check step/ })).toHaveCount(0);
    await page.getByRole("link", { name: /A different way to see a circle/ }).click();
    await expect(page).toHaveURL(/\/p\/post-1/);
});

test("starting a kuki from a track opens the composer through client navigation", async ({
    page,
}) => {
    await page.goto("/@ada/learning-topology");
    await page.locator(".track-tools").getByRole("link", { name: "Post a kuki" }).click();
    await expect(page).toHaveURL(/\/write\?track=track-1$/);
    await expect(page.getByRole("combobox", { name: "Track", exact: true })).toHaveValue("track-1");
});

for (const [theme, color] of [
    ["light", "rgb(226, 221, 211)"],
    ["dark", "rgb(52, 52, 59)"],
] as const) {
    test(`stacked tracks use the same band in ${theme} mode`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: theme });

        for (const [path, selector] of [
            ["/@ada", ".profile-tracks article"],
            ["/@tom", ".profile-tracks article"],
            ["/explore", ".explore-track"],
            ["/tracks/new", ".track-preview"],
            ["/tracks/track-1/edit", ".track-preview"],
            ["/p/post-1", ".reader-about"],
        ]) {
            await page.setViewportSize({ width: 1280, height: 960 });
            await page.goto(path);
            const card = page.locator(selector).first();

            async function checkBand() {
                await expect(card).toBeVisible();
                await expect(card).toHaveCSS("border-top-width", "1px");

                const band = await card.evaluate((element) => {
                    const style = getComputedStyle(element, "::after");

                    return [style.height, style.backgroundColor, style.top];
                });

                expect(band).toEqual(["6px", color, "0px"]);

                if (path === "/@tom") {
                    expect(
                        await card.evaluate(
                            (element) => getComputedStyle(element, "::before").content,
                        ),
                    ).toBe("none");
                }
            }

            await checkBand();

            if (path === "/explore") {
                await expect(page.locator(".explore-list")).toHaveCSS("row-gap", "16px");
            }

            await page.setViewportSize({ width: 390, height: 844 });

            if (selector === ".track-preview" || selector === ".reader-about") {
                await expect(card).toBeHidden();
                continue;
            }

            await checkBand();

            if (path === "/explore") {
                await expect(page.locator(".explore-list")).toHaveCSS("row-gap", "12px");
            }
        }
    });
}
