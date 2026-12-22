import { test, expect, type Page } from "@playwright/test";

// The server presigns and stores uploads in the bucket; the fixtures have no bucket.
async function routeUploads(page: Page) {
    await page.route("**/uploads", (route) =>
        route.fulfill({
            json: { key: "k", url: "/bucket", path: "u1/p.png", width: 1, height: 1 },
        }),
    );

    await page.route("**/bucket", (route) => route.fulfill({ status: 200 }));
}

// Draft saves: POST /api/v1/drafts starts a draft, PUT /api/v1/drafts/{id} updates it.
const draftSave = /\/api\/v1\/drafts(\/[^/]+)?$/;

function failSaves(page: Page, status: number, message: string) {
    return page.route(draftSave, (route) =>
        ["POST", "PUT"].includes(route.request().method())
            ? route.fulfill({ status, json: { error: { message } } })
            : route.continue(),
    );
}

test.beforeEach(async ({ page }) => {
    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-session",
            url: "http://127.0.0.1:5178",
            httpOnly: true,
        },
        { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
    ]);

    await page.goto("/write");
    await expect(page.getByRole("textbox", { name: "Title", exact: true })).toBeEnabled();
});

test("autosaves, reopens and publishes the latest revision", async ({ page }) => {
    await page.getByRole("combobox", { name: "Track", exact: true }).selectOption("track-1");
    await page.getByRole("textbox", { name: "Title", exact: true }).fill("My first proof");
    const editor = page.getByRole("textbox", { name: "Chunk text" });

    await editor.fill("The first idea.");
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    await page.reload();

    await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveValue(
        "My first proof",
    );

    await expect(editor).toHaveText("The first idea.");
    await editor.fill("The corrected idea.");

    const save = page.waitForRequest(
        (request) =>
            request.method() === "PUT" &&
            request.url().includes("/api/v1/drafts/") &&
            request.postData()!.includes("corrected"),
    );

    await page.getByRole("button", { name: "Post", exact: true }).click();
    await save;
    await expect(page).toHaveURL(/\/p\/post-1$/);
});

test("failed saves retain text and can be retried", async ({ page }) => {
    await failSaves(page, 422, "Please check your content.");
    await page.getByRole("textbox", { name: "Chunk text" }).fill("Keep this important note.");
    await expect(page.getByText("Please check your content.", { exact: true })).toBeVisible();
    expect(new URL(page.url()).searchParams.get("draft")).toBeNull();

    await expect
        .poll(() => page.evaluate(() => localStorage.getItem("kk-draft:user-ada:new")))
        .toContain("important note");

    await page.unroute(draftSave);
    await page.getByRole("button", { name: "Retry save" }).click();
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    expect(new URL(page.url()).searchParams.get("draft")).toBeTruthy();

    await expect(page.getByRole("textbox", { name: "Chunk text" })).toHaveText(
        "Keep this important note.",
    );
});

test("a conflict creates a copy without overwriting the original", async ({ page }) => {
    const editor = page.getByRole("textbox", { name: "Chunk text" });

    await editor.fill("The original text.");
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    const original = new URL(page.url()).searchParams.get("draft")!;

    await page.route("**/api/v1/drafts/*", (route) =>
        route.request().method() === "PUT"
            ? route.fulfill({ status: 409, json: { error: { message: "Conflict" } } })
            : route.continue(),
    );

    const copy = page.waitForResponse(
        (r) => r.request().method() === "POST" && r.url().endsWith("/api/v1/drafts"),
    );

    await editor.fill("My independent changes.");
    const { id } = await (await copy).json();

    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    expect(id).not.toBe(original);
    expect(new URL(page.url()).searchParams.get("draft")).toBe(id);
    await page.unroute("**/api/v1/drafts/*");
    await page.reload();

    await expect(page.getByRole("textbox", { name: "Chunk text" })).toHaveText(
        "My independent changes.",
    );
});

test("title Enter focuses the body; code language choice remains manual", async ({ page }) => {
    await page.getByRole("textbox", { name: "Title", exact: true }).fill("A code example");
    await page.getByRole("textbox", { name: "Title", exact: true }).press("Enter");
    await expect(page.getByRole("textbox", { name: "Chunk text" })).toBeFocused();

    await page
        .getByRole("button", {
            name: "Add a quote, picture, formula, code or diagram",
        })
        .click();

    await page.getByRole("menuitem", { name: "Code", exact: true }).click();

    await page
        .getByRole("textbox", { name: "Code", exact: true })
        .fill("SELECT name, count(*) FROM users GROUP BY name;");

    await expect(page.getByRole("combobox", { name: "Code language" })).toContainText("Auto · SQL");
    await page.getByRole("combobox", { name: "Code language" }).selectOption("plaintext");
    await page.getByRole("textbox", { name: "Code", exact: true }).fill("const answer = 42;");
    await expect(page.getByRole("combobox", { name: "Code language" })).toHaveValue("plaintext");
});

test("a deleted draft is not resurrected by retry or further typing", async ({ page }) => {
    const editor = page.getByRole("textbox", { name: "Chunk text" });

    await editor.fill("Saved before deletion.");
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    let attempts = 0;

    await page.route("**/api/v1/drafts/*", async (route) => {
        if (route.request().method() !== "PUT") {
            await route.continue();

            return;
        }

        attempts++;

        await route.fulfill({
            status: 410,
            json: { error: { message: "Deleted elsewhere" } },
        });
    });

    await editor.fill("Preserve this after deletion.");

    await expect(
        page.locator(".error-toast").getByText(/Another device deleted this draft/),
    ).toBeVisible();

    await editor.fill("Preserve the newer text too.");

    await expect(
        page.locator(".error-toast").getByText(/Another device deleted this draft/),
    ).toBeVisible();

    await expect
        .poll(() => page.evaluate(() => Object.values(localStorage).join("")))
        .toContain("newer text");

    expect(attempts).toBe(1);
});

test("leaving offers keep/discard and failed saving stays in the editor", async ({ page }) => {
    await failSaves(page, 503, "Service unavailable");

    await page.getByRole("textbox", { name: "Chunk text" }).fill("Do not lose this.");
    await page.getByRole("button", { name: "Close", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Keep this as a draft?" });

    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Keep draft", exact: true }).click();
    await expect(page.locator(".error-toast")).toContainText("Service unavailable");
    await page.getByRole("button", { name: "Dismiss error" }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Continue writing" }).click();
    await expect(page.getByRole("textbox", { name: "Chunk text" })).toHaveText("Do not lose this.");
});

test("reload recovers the unsaved device copy into the actual editor", async ({ page }) => {
    await failSaves(page, 503, "Offline save");

    await page.getByRole("textbox", { name: "Title", exact: true }).fill("Recover me");

    await page
        .getByRole("textbox", { name: "Chunk text" })
        .fill("The text that never reached the server.");

    await routeUploads(page);

    await page.route("**/api/v1/images", (route) =>
        route.fulfill({ json: { id: "offline", url: "/media/offline" } }),
    );

    await page.route("**/media/offline", (route) =>
        route.fulfill({
            contentType: "image/svg+xml",
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>',
        }),
    );

    await page.getByLabel("Choose picture").setInputFiles({
        name: "image.png",
        mimeType: "image/png",
        buffer: Buffer.from("fixture"),
    });

    const preview = page.locator(".editor-picture img");

    await expect(preview).toBeVisible();
    await expect(page.getByText("Offline save", { exact: true })).toBeVisible();
    page.on("dialog", (dialog) => dialog.accept());
    await page.reload();

    await expect(page.getByRole("textbox", { name: "Title", exact: true })).toHaveValue(
        "Recover me",
    );

    await expect(preview).toBeVisible();

    await expect(page.getByRole("textbox", { name: "Chunk text" })).toContainText(
        "The text that never reached the server.",
    );

    await expect(
        page.getByText("Recovered your unsaved draft from this device.", {
            exact: true,
        }),
    ).toBeVisible();
});

for (const width of [390, 1280]) {
    test(`blank composer uses the supplied ${width}px artboard geometry`, async ({ page }) => {
        await page.setViewportSize({ width, height: width === 390 ? 844 : 1020 });
        await page.evaluate(() => document.fonts.ready);
        const mobile = width === 390;
        const title = page.getByRole("textbox", { name: "Title", exact: true });
        const body = page.getByRole("textbox", { name: "Chunk text" });

        await expect(body).toBeVisible();

        expect(await title.boundingBox()).toEqual(
            mobile
                ? { x: 16, y: 135, width: 358, height: 30 }
                : { x: 331, y: 162, width: 558, height: 35 },
        );

        expect(await body.boundingBox()).toEqual(
            mobile
                ? { x: 16, y: 181, width: 358, height: 130 }
                : { x: 331, y: 209, width: 558, height: 130 },
        );

        await expect(body).toHaveCSS("padding-top", "0px");

        expect(await page.getByRole("button", { name: "Add another chunk" }).boundingBox()).toEqual(
            mobile
                ? { x: 16, y: 331, width: 358, height: 48 }
                : { x: 331, y: 409, width: 558, height: 48 },
        );

        await expect(page.getByRole("heading", { name: "What makes a good kuki" })).toBeVisible();

        if (mobile) {
            await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toHaveCount(
                0,
            );

            await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
            await expect(page.getByRole("toolbar")).toBeInViewport();

            expect(await page.getByRole("button", { name: "Bold" }).boundingBox()).toEqual({
                x: 81,
                y: 764,
                width: 44,
                height: 44,
            });

            await expect(page.getByRole("button", { name: "Post", exact: true })).toBeInViewport();
        }
    });
}

for (const width of [390, 1280]) {
    test(`Picture description is kept on Enter and Escape at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        await routeUploads(page);

        await page.route("**/api/v1/images", (route) =>
            route.fulfill({ json: { id: "test-image", url: "/media/test-image" } }),
        );

        await page.route("**/media/test-image", (route) =>
            route.fulfill({
                contentType: "image/svg+xml",
                body: '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="400"><rect width="500" height="400" fill="teal"/></svg>',
            }),
        );

        const chunks = page.getByRole("textbox", { name: "Chunk text" });

        await chunks.first().fill("A B-tree grows.");

        await page.getByLabel("Choose picture").setInputFiles({
            name: "picture.png",
            mimeType: "image/png",
            buffer: Buffer.from("fixture"),
        });

        const picture = page.locator(".editor-picture img");

        await expect(picture).toHaveCSS("height", width === 390 ? "180px" : "200px");
        await page.getByRole("button", { name: "Add another chunk" }).click();
        await expect(chunks).toHaveCount(2);
        await chunks.first().click({ position: { x: 12, y: 12 } });
        await page.getByRole("button", { name: "Add alt text" }).click();
        const input = page.getByRole("textbox", { name: "Describe the picture" });

        await expect(input).toBeFocused();
        await input.fill("First description");
        await input.press("Enter");
        await expect(input).toBeHidden();
        await expect(picture).toHaveAttribute("alt", "First description");
        await page.getByRole("button", { name: "Edit alt text" }).click();
        await input.fill("A B-tree splits");
        await input.press("Escape");
        await expect(input).toBeHidden();
        await expect(picture).toHaveAttribute("alt", "A B-tree splits");
        await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Remove picture" }).click();
        await expect(picture).toHaveCount(0);
    });
}

test("formula and diagram previews update, retain the last drawing and can be removed", async ({
    page,
}) => {
    const add = page.getByRole("button", { name: /Add a quote/ });

    await add.click();
    await page.getByRole("menuitem", { name: "Formula" }).click();
    const formula = page.getByLabel("Formula", { exact: true });

    await expect(formula).toBeFocused();
    await page.keyboard.type("x^2");
    await expect(page.locator(".editor-notation .katex")).toBeVisible();
    await page.getByRole("button", { name: "Remove formula" }).click();
    await expect(page.locator(".editor-notation")).toHaveCount(0);
    await add.click();
    await page.getByRole("menuitem", { name: "Diagram" }).click();
    const source = page.getByLabel("Diagram", { exact: true });

    await source.fill(`flowchart LR
  A[Insert key] --> B{Page full?}
  B -- yes --> C[Split page]
  B -- no --> D[Write key]
  C --> D`);

    const drawing = page.locator(".diagram-preview svg");

    await expect(drawing).toBeVisible({ timeout: 10000 });
    // The artboard has a second chunk, which adds the left gutter.
    await page.getByRole("button", { name: "Add another chunk" }).click();
    const chunks = page.getByRole("textbox", { name: "Chunk text" });

    await expect(chunks).toHaveCount(2);
    await chunks.first().click({ position: { x: 12, y: 12 } });
    await source.focus();
    const preview = await drawing.boundingBox();

    expect(Math.round(preview!.width)).toBe(541);
    expect(Math.round(preview!.height)).toBe(93);

    await source.fill("flowchart LR\nA --> [");
    await expect(page.locator(".error-toast").getByText(/last drawing stays/)).toBeVisible();
    await expect(drawing).toBeVisible();
    await source.fill("flowchart LR\nA --> C");
    await expect(page.locator(".error-toast").getByText(/last drawing stays/)).toBeHidden();
    await page.getByRole("button", { name: "Remove diagram" }).click();
    await expect(drawing).toHaveCount(0);
});

test("the attachment menu focuses a new quote and keeps its attribution", async ({ page }) => {
    await page.getByLabel("Chunk text").pressSequentially("An introduction.");
    await page.getByRole("button", { name: /Add a quote/ }).click();

    await expect(page.getByRole("menuitem")).toHaveText([
        "Quote",
        "Picture",
        "Formula",
        "Code",
        "Diagram",
    ]);

    await page.getByRole("menuitem", { name: "Quote" }).click();
    const quote = page.getByRole("textbox", { name: "Quote", exact: true });

    await expect(quote).toBeFocused();
    await expect(page.locator(".tiptap > p + .node-kukiBlock")).toHaveCount(0);
    await quote.fill("A quotation");
    const source = page.getByLabel("Quote source");

    await source.fill("Author, page 42");
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    await page.reload();
    await expect(quote).toHaveValue("A quotation");
    await expect(source).toHaveValue("Author, page 42");
    await page.getByRole("button", { name: "Remove quote" }).click();
    await expect(quote).toHaveCount(0);
});

test("the default roadmap step fits beside the track and can be cleared", async ({ page }) => {
    await page.route("**/api/v1/tracks/track-1/steps", (route) =>
        route.fulfill({
            json: {
                selected: "second",
                steps: [
                    { id: "first", title: "First", checked_at: "2026-12-10" },
                    {
                        id: "second",
                        title: "Continuous batching, PagedAttention and vLLM",
                    },
                ],
            },
        }),
    );

    await page.getByRole("combobox", { name: "Track", exact: true }).selectOption("track-1");
    const steps = page.getByRole("combobox", { name: "Roadmap step (optional)" });

    await expect(steps).toHaveValue("second");
    await expect(steps.getByText("✓ First")).toHaveCount(1);
    await steps.selectOption("");
    await expect(steps).toHaveValue("");
    await page.setViewportSize({ width: 320, height: 740 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("opening for a chapter creates no draft until something is written", async ({ page }) => {
    await page.route("**/api/v1/tracks/track-1/steps", (route) =>
        route.fulfill({ json: { selected: "first", steps: [{ id: "first", title: "First" }] } }),
    );

    const saves: string[] = [];

    page.on("request", (r) => {
        if (r.method() === "PUT" && r.url().includes("/api/v1/drafts/")) {
            saves.push(r.url());
        }
    });

    await page.goto("/write?track=track-1");

    await expect(page.getByRole("combobox", { name: "Roadmap step (optional)" })).toHaveValue(
        "first",
    );

    await page.waitForTimeout(1000);
    expect(saves).toEqual([]);
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await expect(page).toHaveURL(/\/drafts$/);
    expect(saves).toEqual([]);
});

for (const width of [390, 1280]) {
    test(`only the active chunk has move and remove controls at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        const add = page.getByRole("button", { name: "Add another chunk" });
        const chunks = page.getByRole("textbox", { name: "Chunk text" });

        await chunks.first().fill("First note");
        await add.click();
        await chunks.last().fill("Second note");
        await expect(page.getByRole("button", { name: /Remove chunk/ })).toHaveCount(1);
        await expect(page.getByRole("button", { name: "Remove chunk 2" })).toBeVisible();
        await chunks.first().focus();
        await page.getByRole("button", { name: "Move chunk 1 down" }).click();
        await expect(chunks.last()).toHaveText("First note");
        await page.getByRole("button", { name: "Remove chunk 2" }).click();
        await expect(chunks).toHaveText("Second note");
        await expect(page.getByRole("toolbar", { name: "Add and format" })).toBeVisible();
        await expect(page.getByRole("button", { name: /Remove chunk/ })).toHaveCount(0);
    });
}

for (const width of [320, 384, 1280]) {
    test("inline math toggles selected text and typing at " + width + "px", async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const editor = page.getByRole("textbox", { name: "Chunk text" });

        const tool = page.getByRole("button", {
            name: "Inline math",
            exact: true,
        });

        await editor.fill("x+2");
        await editor.press("ControlOrMeta+a");
        await expect(tool).toBeInViewport({ ratio: 1 });
        await tool.click();
        await expect(tool).toHaveAttribute("aria-pressed", "true");
        await expect(editor.locator("annotation")).toHaveText("x+2");
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await tool.click();
        await expect(tool).toHaveAttribute("aria-pressed", "false");
        await expect(editor).toHaveText("x+2");

        await editor.fill("Area is ");
        await editor.press("End");
        await tool.click();
        await expect(editor).toBeFocused();
        await page.keyboard.type("\\pi r^2");

        const saved = page.waitForRequest(
            (r) =>
                ["POST", "PUT"].includes(r.method()) &&
                draftSave.test(new URL(r.url()).pathname) &&
                r.postData()?.includes("today.") === true,
        );

        await tool.click();
        await expect(tool).toHaveAttribute("aria-pressed", "false");
        await expect(editor).toBeFocused();
        await page.keyboard.type(" today.");

        expect((await saved).postDataJSON().content.chunks[0].blocks[0].md).toBe(
            "Area is $\\pi r^2$ today.",
        );

        await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
        await page.reload();
        await expect(editor.locator("annotation")).toHaveText("\\pi r^2");
        await editor.locator(".inline-expression").click();
        await tool.click();
        await expect(editor).toHaveText("Area is \\pi r^2 today.");
    });
}

test("reverting before autosave clears the device copy", async ({ page }) => {
    const title = page.getByRole("textbox", { name: "Title", exact: true });

    await title.fill("Keep this one");
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    await title.fill("Temporary");
    await title.fill("Keep this one");
    await page.reload();
    await expect(title).toHaveValue("Keep this one");
    await expect(page.getByText(/Recovered your unsaved/)).toHaveCount(0);
});

test("a recovered change keeps the revision it was based on", async ({ page }) => {
    const title = page.getByRole("textbox", { name: "Title", exact: true });

    await title.fill("On the server");
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    const id = new URL(page.url()).searchParams.get("draft")!;

    await page.evaluate((id) => {
        localStorage.setItem(
            "kk-draft:user-ada:" + id,
            JSON.stringify({
                track_id: null,
                base_revision: 0,
                content: {
                    v: 1,
                    title: "Offline note",
                    chunks: [{ id: "a", blocks: [] }],
                },
            }),
        );
    }, id);

    const request = page.waitForRequest(
        (r) => r.method() === "PUT" && r.url().endsWith("/drafts/" + id),
    );

    await page.reload();
    await expect(title).toHaveValue("Offline note");
    expect((await request).postDataJSON().base_revision).toBe(0);
});

test("a new chunk cannot enable posting while a picture uploads", async ({ page }) => {
    await page.getByRole("combobox", { name: "Track", exact: true }).selectOption("track-1");
    const editor = page.getByLabel("Chunk text").first();

    await editor.pressSequentially("A picture!");
    await page.keyboard.press("ArrowLeft");
    const post = page.getByRole("button", { name: "Post", exact: true });

    await expect(post).toBeEnabled();
    let finish!: () => void;

    const pending = new Promise<void>((resolve) => {
        finish = resolve;
    });

    await routeUploads(page);

    await page.route("**/api/v1/images", async (route) => {
        await pending;
        await route.fulfill({ json: { id: "demo", url: "/media/demo" } });
    });

    await page.route("**/media/demo", (route) =>
        route.fulfill({
            contentType: "image/svg+xml",
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>',
        }),
    );

    await page.getByRole("button", { name: /Add a quote/ }).click();
    const picker = page.waitForEvent("filechooser");

    await page.getByRole("menuitem", { name: "Picture" }).click();

    await (
        await picker
    ).setFiles({
        name: "demo.png",
        mimeType: "image/png",
        buffer: Buffer.from("example"),
    });

    await expect(post).toBeDisabled();
    const uploading = page.getByRole("status", { name: "Uploading picture" });

    await expect(uploading).toBeVisible();
    await editor.press("Home");
    await page.keyboard.type("Here is ");
    await page.getByRole("button", { name: "Add another chunk" }).click();
    await expect(page.getByRole("textbox", { name: "Chunk text" })).toHaveCount(2);
    await expect(post).toBeDisabled();
    const second = page.getByLabel("Chunk text").last();

    await second.click();
    finish();
    await expect(page.locator(".editor-picture img")).toBeVisible();
    await expect(editor.locator("p")).toHaveText(["Here is A picture", "!"]);
    await expect(second).toBeFocused();
    await expect(post).toBeEnabled();
    await expect(uploading).toHaveCount(0);
});

test("a failed picture upload shows a toast and adds no picture", async ({ page }) => {
    await page.route("**/uploads", (route) =>
        route.fulfill({
            status: 422,
            json: { error: { message: "Images can be up to 5 MB." } },
        }),
    );

    await page.getByLabel("Chunk text").first().fill("Text");

    await page.getByLabel("Choose picture").setInputFiles({
        name: "picture.png",
        mimeType: "image/png",
        buffer: Buffer.from("example"),
    });

    await expect(page.locator(".error-toast")).toContainText("Images can be up to 5 MB.");
    await expect(page.getByRole("status", { name: "Uploading picture" })).toHaveCount(0);
    await expect(page.locator(".editor-picture")).toHaveCount(0);
});

test("keeping a draft removes the device copy after confirmation", async ({ page }) => {
    const id = new URL(page.url()).searchParams.get("draft")!;

    await page.getByRole("textbox", { name: "Chunk text" }).fill("Save on close.");
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await page.getByRole("button", { name: "Keep draft", exact: true }).click();
    await expect(page).toHaveURL(/\/drafts$/);

    expect(
        await page.evaluate((id) => localStorage.getItem("kk-draft:user-ada:" + id), id),
    ).toBeNull();
});

test("typing inside a function keeps the caret before the closing brace", async ({ page }) => {
    await page.getByRole("button", { name: /Add a quote/ }).click();
    await page.getByRole("menuitem", { name: "Code", exact: true }).click();
    const code = page.getByLabel("Code", { exact: true });

    await expect(code).toBeFocused();
    await page.keyboard.insertText("func main() {  }");
    await code.press("ArrowLeft");
    await code.press("ArrowLeft");
    await page.keyboard.type("return");
    await expect(code).toHaveText("func main() { return }");
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    await page.keyboard.type(" 1");
    await expect(code).toHaveText("func main() { return 1 }");
    await code.press("ControlOrMeta+z");
    await expect(code).toHaveText("func main() { return }");
    await code.press("ControlOrMeta+Shift+z");
    await expect(code).toHaveText("func main() { return 1 }");
});

test("inserts an attachment at the caret and keeps both sides after reload", async ({ page }) => {
    const editor = page.getByLabel("Chunk text");

    await editor.pressSequentially("BeforeAfter");

    for (let i = 0; i < 5; i++) {
        await page.keyboard.press("ArrowLeft");
    }

    await page.getByRole("button", { name: /Add a quote/ }).click();
    await page.getByRole("menuitem", { name: "Formula" }).click();
    const formula = page.getByLabel("Formula", { exact: true });

    await formula.fill("x^2");
    const parts = editor.locator("p, input");

    await expect(parts.first()).toHaveText("Before");
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    await page.reload();
    await expect(parts.first()).toHaveText("Before");
    await expect(parts.nth(1)).toHaveValue("x^2");
    await expect(parts.nth(2)).toHaveText("After");
});

test("CodeMirror pairs brackets, indents Go and saves multiline code on mobile", async ({
    page,
}) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: /Add a quote/ }).click();
    await page.getByRole("menuitem", { name: "Code", exact: true }).click();
    await page.getByLabel("Code language").selectOption("go");
    const code = page.getByLabel("Code", { exact: true });

    await code.focus();
    await page.keyboard.type("func main() {");
    await expect(code).toHaveText("func main() {}");
    await expect(code.getByText("func", { exact: true })).toHaveCSS("color", "rgb(127, 209, 230)");
    await page.keyboard.press("Enter");
    await page.keyboard.type("return");
    const lines = code.locator(".cm-line");

    await expect(lines).toHaveText(["func main() {", "return", "}"]);
    expect(await lines.nth(1).textContent()).toMatch(/^\s+return$/);
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    await page.reload();
    await expect(lines).toHaveText(["func main() {", "return", "}"]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("Escape continues after a middle attachment and removal returns to prose", async ({
    page,
}) => {
    const body = page.getByLabel("Chunk text");

    await body.pressSequentially("AB");
    await page.keyboard.press("ArrowLeft");
    await page.getByRole("button", { name: /Add a quote/ }).click();
    await page.getByRole("menuitem", { name: "Code", exact: true }).click();
    await expect(page.getByLabel("Code", { exact: true })).toBeFocused();
    await page.keyboard.type("x");
    await page.keyboard.press("Escape");
    await expect(body).toBeFocused();
    await page.keyboard.type("second");
    await expect(body.locator("p")).toHaveText(["A", "secondB"]);
    await page.getByRole("button", { name: "Remove code" }).click();
    await expect(body).toBeFocused();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByLabel("Code", { exact: true })).toHaveText("x");
    await page.getByRole("button", { name: "Add another chunk" }).click();
    await expect(body.last()).toBeFocused();
});

test("move a formula above prose and return to writing with ArrowDown", async ({ page }) => {
    const editor = page.getByLabel("Chunk text");

    await editor.pressSequentially("After");
    await page.getByRole("button", { name: /Add a quote/ }).click();
    await page.getByRole("menuitem", { name: "Formula" }).click();
    const input = page.getByLabel("Formula", { exact: true });

    await expect(input).toBeFocused();
    await input.fill("x");
    await input.press("Alt+ArrowUp");
    await expect(editor.locator("input,p").first()).toHaveValue("x");
    await page.keyboard.press("Enter");
    await expect(input).toBeFocused();
    await input.press("End");
    await input.press("ArrowDown");
    await expect(editor).toBeFocused();
    await page.keyboard.type("Before");
    await expect(editor.locator("p").first()).toHaveText("BeforeAfter");
});

test("paste Markdown with fenced code, link selected text and paste a picture", async ({
    page,
}) => {
    const body = page.getByLabel("Chunk text");

    await body.click();

    async function paste(text: string) {
        await body.evaluate((element, text) => {
            const clipboardData = new DataTransfer();

            if (text) {
                clipboardData.setData("text/plain", text);
            } else {
                clipboardData.items.add(new File(["example"], "screen.png", { type: "image/png" }));
            }

            element.dispatchEvent(
                new ClipboardEvent("paste", {
                    clipboardData,
                    bubbles: true,
                    cancelable: true,
                }),
            );
        }, text);
    }

    await paste("**Proof** with `x`\n\n```go\nreturn x\n```\n\nDone");
    await expect(body.locator("strong")).toHaveText("Proof");
    await expect(body.locator("code")).toHaveText("x");
    await expect(page.getByLabel("Code", { exact: true })).toHaveText("return x");
    await body.getByText("Done", { exact: true }).dblclick();
    await paste("https://example.org");

    await expect(body.getByRole("link", { name: "Done" })).toHaveAttribute(
        "href",
        "https://example.org",
    );

    await page.keyboard.press("ArrowRight");
    await routeUploads(page);

    await page.route("**/api/v1/images", (route) =>
        route.fulfill({ json: { id: "clipboard", url: "/media/clip" } }),
    );

    await page.route("**/media/clip", (route) =>
        route.fulfill({
            contentType: "image/svg+xml",
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"/>',
        }),
    );

    await paste("");
    await expect(body.locator(".editor-picture img")).toBeVisible();
    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Code", { exact: true })).toHaveText("return x");
    await expect(body.getByRole("link", { name: "Done" })).toBeVisible();
});

test("Diff highlights additions, deletions and hunk headers in the editor and reader", async ({
    page,
}) => {
    await page.getByRole("button", { name: /Add a quote/ }).click();
    await page.getByRole("menuitem", { name: "Code", exact: true }).click();
    await page.getByLabel("Code language").selectOption("diff");
    const input = page.getByLabel("Code", { exact: true });

    await input.focus();
    await page.keyboard.insertText("@@ -1 +1 @@\n-return oldName\n+return name");

    for (const root of [input, page.locator('.code[data-lang="diff"] pre')]) {
        if (root !== input) {
            await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
            await page.goto("/p/blocks");
        }

        await expect(root.getByText("-return oldName", { exact: true })).toHaveCSS(
            "color",
            "rgb(255, 138, 128)",
        );

        await expect(root.getByText("+return name", { exact: true })).toHaveCSS(
            "color",
            "rgb(143, 214, 168)",
        );

        await expect(root.getByText("@@ -1 +1 @@", { exact: true })).toHaveCSS(
            "color",
            "rgb(127, 209, 230)",
        );
    }
});

test("Post a kuki opens the composer without a server round trip", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const waited: string[] = [];

    page.on("request", (r) => {
        if (r.url().includes(".data") || r.url().includes("/api/v1/drafts")) {
            waited.push(r.url());
        }
    });

    await page.getByRole("link", { name: "Post a kuki" }).first().click();
    await expect(page.getByRole("textbox", { name: "Title", exact: true })).toBeEnabled();

    await expect(
        page.getByRole("combobox", { name: "Track", exact: true }).locator("option"),
    ).toHaveCount(2);

    expect(new URL(page.url()).searchParams.get("draft")).toBeNull();
    expect(waited).toEqual([]);

    const created = page.waitForResponse(
        (r) => r.request().method() === "POST" && r.url().endsWith("/api/v1/drafts"),
    );

    await page.getByRole("textbox", { name: "Title", exact: true }).fill("A real draft");
    const { id } = await (await created).json();

    await expect(page.getByText("Draft saved", { exact: true })).toBeVisible();
    expect(new URL(page.url()).searchParams.get("draft")).toBe(id);
});
