import { test, expect, type Page } from "@playwright/test";

const url = "http://127.0.0.1:5178";

async function signIn(page: Page) {
    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);
}

test("writes a comment and a reply, then deletes the comment", async ({ page }) => {
    await signIn(page);
    await page.goto("/p/post-1");
    const comments = page.locator("#comments");

    await expect(comments.getByRole("heading", { name: "Comments" })).toBeVisible();
    await expect(comments.getByRole("listitem").first()).toContainText("Tomás Ruiz");

    const box = comments.getByRole("textbox", { name: "Add a comment" });

    await box.click();
    const post = comments.getByRole("button", { name: "Comment", exact: true });

    await expect(post).toBeDisabled();
    await box.pressSequentially("Is the map onto the circle?");
    await post.click();

    const mine = comments.getByRole("listitem").filter({ hasText: "Is the map onto" });

    await expect(mine).toContainText("Ada Lovelace");
    await expect(mine.locator(".comment-lit")).toHaveCount(1);

    await mine.getByRole("button", { name: "Reply to Ada Lovelace" }).click();
    const reply = comments.getByRole("textbox", { name: "Reply to Ada Lovelace" });

    await expect(comments.getByRole("button", { name: "Reply", exact: true })).toBeDisabled();
    await reply.pressSequentially("Answering myself: yes.");
    await comments.getByRole("button", { name: "Reply", exact: true }).click();

    await expect(
        comments.getByRole("listitem").filter({ hasText: "Answering myself" }),
    ).toHaveAttribute("aria-level", "2");

    await mine.getByRole("button", { name: /More options/ }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await expect(mine.getByRole("alertdialog")).toContainText("Delete your comment? Replies stay.");
    await mine.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(comments.getByText("Comment deleted by its author")).toBeVisible();
    await expect(comments.getByText("Answering myself: yes.")).toBeVisible();
});

test("the kuki’s author removes a comment", async ({ page }) => {
    await signIn(page);
    await page.goto("/p/post-1");
    const row = page.locator("#comments [role=listitem]").filter({ hasText: "homotopy" });

    await expect(row.locator("a.mention")).toHaveAttribute("href", "/@ada");
    await row.getByRole("button", { name: /More options/ }).click();
    await expect(page.getByRole("menuitem", { name: "Edit" })).toHaveCount(0);
    await page.getByRole("menuitem", { name: "Remove from my kuki" }).click();
    await expect(row.getByRole("alertdialog")).toContainText("Remove this comment?");
    await row.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(page.locator("#comments")).not.toContainText("homotopy");
});

test("reacts to a comment", async ({ page }) => {
    await signIn(page);
    await page.goto("/p/post-1");
    const row = page.locator("#comments [role=listitem]").filter({ hasText: "the circle come" });

    await row.getByRole("button", { name: "React to Tomás Ruiz’s comment" }).click();
    await page.getByRole("menuitem", { name: "Insightful" }).click();
    await expect(row.getByRole("button", { name: /Your reaction: Insightful/ })).toBeVisible();
});

test("shows a linked comment first and on a tint", async ({ page }) => {
    await signIn(page);
    await page.goto("/p/post-1");
    await page.locator("#comments").getByRole("textbox", { name: "Add a comment" }).click();
    await page.keyboard.type("Linked later");
    await page.getByRole("button", { name: "Comment", exact: true }).click();

    const id = await page
        .locator("#comments [role=listitem]")
        .filter({ hasText: "Linked later" })
        .getAttribute("id");

    await page.goto("/p/post-1?comment=" + id!.replace("comment-", ""));
    const first = page.locator("#comments [role=listitem]").first();

    await expect(first).toContainText("Linked later");
    await expect(first.locator(".comment-lit")).toHaveCount(1);
});

test("guests read comments and are asked to sign in", async ({ page }) => {
    await page.context().addCookies([{ name: "kk_notice", value: "1", url }]);
    await page.goto("/p/post-1");
    const comments = page.locator("#comments");

    await expect(comments).toContainText("Anyone can read comments. Members can write them.");
    await expect(comments.getByRole("textbox")).toHaveCount(0);
    await expect(comments.getByRole("link", { name: "Sign in to reply" }).first()).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(comments.getByRole("link", { name: "Sign in to comment" })).toBeVisible();
});

test("cards link to the kuki’s comments", async ({ page }) => {
    await signIn(page);
    await page.goto("/");
    const link = page.locator(".post-actions").first().getByRole("link", { name: "Comment" });

    await expect(link).toHaveAttribute("href", /#comments$/);
});

test("shows inline math in the comment box once, as the formula", async ({ page }) => {
    await signIn(page);
    await page.goto("/p/post-1");
    const comments = page.locator("#comments");

    await comments.getByRole("textbox", { name: "Add a comment" }).click();
    await page.keyboard.type("so ");
    await comments.getByRole("button", { name: "Inline math" }).click();
    await page.keyboard.type("x^2");
    await comments.getByRole("button", { name: "Inline math" }).click();
    await page.keyboard.type(" then");

    await expect(comments.locator(".inline-expression .katex")).toHaveCount(1);
    await expect(comments.locator(".math-source")).toHaveCSS("font-size", "0px");
});

test("keeps the comment box tools and buttons on one line on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await signIn(page);
    await page.goto("/p/post-1");
    const comments = page.locator("#comments");

    await comments.getByRole("textbox", { name: "Add a comment" }).click();
    const tools = await comments.getByRole("toolbar", { name: "Add and format" }).boundingBox();
    const cancel = await comments.getByRole("button", { name: "Cancel" }).boundingBox();

    expect(Math.abs(tools!.y + tools!.height / 2 - (cancel!.y + cancel!.height / 2))).toBeLessThan(
        2,
    );
});

test("a new line drops bold, italic, inline code and inline math", async ({ page }) => {
    await signIn(page);
    await page.goto("/p/post-1");
    const comments = page.locator("#comments");
    const box = comments.getByRole("textbox", { name: "Add a comment" });
    const toolbar = comments.getByRole("toolbar", { name: "Add and format" });

    for (const tool of ["Bold", "Italic", "Code in a sentence", "Inline math"]) {
        for (const key of ["Enter", "Shift+Enter"]) {
            await box.fill("");
            await toolbar.getByRole("button", { name: tool, exact: true }).click();
            await box.pressSequentially("x");
            await box.press(key);
            await box.pressSequentially("plain");

            await expect(box).toContainText("plain");

            await expect(
                box.locator("strong, em, code, var, .math-source").filter({ hasText: "plain" }),
                `${tool} after ${key}`,
            ).toHaveCount(0);
        }
    }
});

test("shows comments on a kuki opened at its slug", async ({ page }) => {
    await page.goto("/p/a-circle-post-1");
    const comments = page.locator("#comments");

    await expect(page).toHaveURL(/\/p\/a-circle-post-1$/);
    await expect(comments.getByRole("listitem").first()).toContainText("Tomás Ruiz");
});
