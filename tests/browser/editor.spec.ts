import { test, expect, type Locator } from "@playwright/test";

async function selectText(editor: Locator, text: string) {
    await editor.evaluate((element, text) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        let node: Node | null;

        while ((node = walker.nextNode())) {
            const start = node.textContent!.indexOf(text);

            if (start < 0) {
                continue;
            }

            const range = document.createRange();

            range.setStart(node, start);
            range.setEnd(node, start + text.length);
            element.focus();
            const selection = window.getSelection()!;

            selection.removeAllRanges();
            selection.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));

            return;
        }

        throw new Error(`Text not found: ${text}`);
    }, text);
}

test.beforeEach(async ({ page }) => {
    page.on("dialog", () => {
        throw new Error("Editor must not open browser dialogs");
    });

    await page.context().addCookies([
        {
            name: "kk_at",
            value: "fixture-session",
            url: "http://127.0.0.1:5178",
            httpOnly: true,
        },
        { name: "kk_notice", value: "1", url: "http://127.0.0.1:5178" },
    ]);

    await page.goto("/tracks/track-1/roadmap/edit");

    await expect(page.getByRole("textbox", { name: "Step notes" })).toHaveAttribute(
        "contenteditable",
        "true",
    );
});

for (const width of [390, 1280]) {
    test(`link selection, edit, removal and formatting at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        const editor = page.getByRole("textbox", { name: "Step notes" });

        await editor.fill("Read source today");
        await selectText(editor, "source");
        const toolbar = page.getByRole("toolbar", { name: "Add and format" });

        await expect(
            toolbar.getByRole("button", { name: "Link", exact: true }).locator("svg"),
        ).toBeVisible();

        await toolbar.getByRole("button", { name: "Link", exact: true }).click();
        const address = page.getByRole("textbox", { name: "Link address" });

        await expect(address).toBeFocused();
        await address.fill("example.com/article");
        await address.press("Enter");
        await expect(editor.locator("a")).toHaveText("source");
        await expect(editor.locator("a")).toHaveAttribute("href", "https://example.com/article");
        await expect(editor).toHaveText("Read source today");
        await selectText(editor, "source");
        await toolbar.getByRole("button", { name: "Bold", exact: true }).click();
        await expect(editor.locator("strong")).toHaveText("source");

        await expect(toolbar.getByRole("button", { name: "Bold", exact: true })).toHaveAttribute(
            "aria-pressed",
            "true",
        );

        await selectText(editor, "source");
        await editor.press("ControlOrMeta+k");
        await expect(address).toHaveValue("https://example.com/article");
        await address.fill("https://example.org/revised");
        await page.getByRole("button", { name: "Save link", exact: true }).click();
        await expect(editor.locator("a")).toHaveAttribute("href", "https://example.org/revised");
        await selectText(editor, "source");
        await editor.press("ControlOrMeta+k");
        await page.getByRole("button", { name: "Remove link", exact: true }).click();
        await expect(editor.locator("a")).toHaveCount(0);
        await expect(editor.locator("strong")).toHaveText("source");

        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
            true,
        );
    });
}

test("invalid links preserve text and selection; Escape cancels without submitting the form", async ({
    page,
}) => {
    const editor = page.getByRole("textbox", { name: "Step notes" });

    await editor.fill("Keep my words");
    await selectText(editor, "my words");
    await editor.press("ControlOrMeta+k");
    const address = page.getByRole("textbox", { name: "Link address" });

    for (const invalid of [
        "javascript:alert(1)",
        "data:text/html,test",
        "https://",
        "not a link",
    ]) {
        await address.fill(invalid);
        await address.press("Enter");

        await expect(page.locator(".error-toast")).toContainText(
            "Enter a valid http or https link.",
        );

        await expect(address).toBeFocused();
        await expect(editor).toHaveText("Keep my words");
        await expect(editor.locator("a")).toHaveCount(0);
    }

    await address.press("Escape");
    await expect(address).not.toBeVisible();
    await expect(editor).toBeFocused();
    expect(await page.evaluate(() => window.getSelection()?.toString())).toBe("my words");
    await expect(page).toHaveURL(/roadmap\/edit$/);
});

test("inserting a link at the caret preserves the rest of the text and saves Markdown", async ({
    page,
}) => {
    const editor = page.getByRole("textbox", { name: "Step notes" });

    await page.getByRole("textbox", { name: "Step 1", exact: true }).fill("Research");
    await editor.fill("Source: ");
    await editor.press("ControlOrMeta+End");
    await editor.press("ControlOrMeta+k");
    await page.getByRole("textbox", { name: "Link address" }).fill("https://example.com");
    await page.getByRole("button", { name: "Add link", exact: true }).click();
    await expect(editor.locator("a")).toHaveAttribute("href", "https://example.com/");

    const request = page.waitForRequest(
        (request) =>
            request.method() === "PUT" && request.url().endsWith("/api/v1/tracks/track-1/roadmap"),
    );

    await page.getByRole("button", { name: "Create roadmap" }).click();
    const saved = (await request).postDataJSON();

    expect(saved.steps[0].body_md).toContain("[https://example.com/](https://example.com/)");
    expect(saved.steps[0].body_md).toContain("Source:");
});

test("leaving the link editor cancels without stealing focus or changing the text", async ({
    page,
}) => {
    const editor = page.getByRole("textbox", { name: "Step notes" });

    await editor.fill("Keep this text");
    await selectText(editor, "this text");
    await editor.press("ControlOrMeta+k");
    await page.getByRole("textbox", { name: "Link address" }).fill("https://example.com");
    const title = page.getByRole("textbox", { name: "Step 1", exact: true });

    await title.click();
    await expect(title).toBeFocused();
    await expect(page.getByRole("textbox", { name: "Link address" })).not.toBeVisible();
    await expect(editor).toHaveText("Keep this text");
    await expect(editor.locator("a")).toHaveCount(0);
});

test("steps retain notes across collapse and removal needs confirmation", async ({ page }) => {
    const title = page.getByRole("textbox", { name: "Step 1", exact: true });

    await title.fill("Start here");
    const notes = page.getByRole("textbox", { name: "Step notes" });

    await notes.fill("Retain this");
    const toggle = page.getByRole("button", { name: "Step 1 notes" });

    await toggle.click();
    await expect(notes).toHaveCount(0);
    await toggle.click();
    await expect(notes).toHaveText("Retain this");
    await page.getByRole("button", { name: "Add step" }).click();
    await expect(page.getByLabel("Step 3", { exact: true })).toBeFocused();
    await page.getByRole("button", { name: "Delete step 1" }).click();
    await page.getByRole("alertdialog").getByText("Cancel").click();
    await expect(title).toHaveValue("Start here");
    await page.getByRole("button", { name: "Delete step 1" }).click();
    await page.getByRole("alertdialog").getByText("Delete step", { exact: true }).click();
    await expect(title).toHaveValue("");
});

test("a new line in step notes drops bold and italic", async ({ page }) => {
    const editor = page.getByRole("textbox", { name: "Step notes" });
    const toolbar = page.getByRole("toolbar", { name: "Add and format" });

    for (const tool of ["Bold", "Italic"]) {
        for (const key of ["Enter", "Shift+Enter"]) {
            await editor.fill("");
            await toolbar.getByRole("button", { name: tool, exact: true }).click();
            await editor.pressSequentially("x");
            await editor.press(key);
            await editor.pressSequentially("plain");

            await expect(editor.locator("p").last()).toContainText("plain");

            await expect(
                editor.locator("strong, em, code, var").filter({ hasText: "plain" }),
                `${tool} after ${key}`,
            ).toHaveCount(0);
        }
    }
});
