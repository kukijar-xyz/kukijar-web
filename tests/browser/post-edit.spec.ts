import { expect, test } from "@playwright/test";

test("editing a published kuki preserves its chunks and never creates a draft", async ({
    page,
}) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);

    const writes: string[] = [];

    page.on("request", (request) => {
        if (request.method() !== "GET") {
            writes.push(request.method() + " " + new URL(request.url()).pathname);
        }
    });

    await page.goto("/p/post-1");
    await page.getByRole("button", { name: "More kuki options" }).click();
    await page.getByRole("menuitem", { name: "Edit kuki" }).click();
    const title = page.getByRole("textbox", { name: "Title", exact: true });

    await expect(title).toHaveValue("A different way to see a circle");

    await expect(page.getByRole("textbox", { name: "Chunk text" })).toContainText(
        "Today I learned",
    );

    await title.fill("Another way");
    await page.getByRole("button", { name: "Close", exact: true }).click();
    await page.getByRole("button", { name: "Continue editing" }).click();
    let attempts = 0;

    await page.route("**/api/v1/posts/post-1", async (route) => {
        const content = route.request().postDataJSON().content;

        expect(content).toMatchObject({
            title: "Another way",
            step_id: "",
            chunks: [
                {
                    id: "c1",
                    blocks: [
                        {
                            type: "text",
                            md: "Today I learned why a continuous map can change a shape without tearing it.",
                        },
                    ],
                },
            ],
        });

        attempts++;

        if (attempts === 1) {
            await route.fulfill({
                status: 422,
                json: { error: { code: "invalid", message: "Please try again." } },
            });

            return;
        }

        await route.fulfill({ json: { id: "post-1" } });
    });

    const save = page.getByRole("button", { name: "Save changes" });

    await save.click();
    await expect(page.locator(".error-toast")).toContainText("Please try again.");
    await expect(title).toHaveValue("Another way");
    await save.click();
    await expect(page).toHaveURL(/\/p\/post-1$/);
    expect(writes).toEqual(["PUT /api/v1/posts/post-1", "PUT /api/v1/posts/post-1"]);
});

test("deletion uses the server's Undo details without fetching the deleted kuki", async ({
    page,
}) => {
    const url = "http://127.0.0.1:5178";

    await page.context().addCookies([
        { name: "kk_at", value: "fixture-session", url },
        { name: "kk_notice", value: "1", url },
    ]);

    await page.goto("/p/post-1/delete");

    await page.route("**/api/v1/posts/post-1", async (route) => {
        expect(route.request().method()).toBe("DELETE");

        await route.fulfill({
            json: {
                id: "post-1",
                label: "The server's deletion label",
                track: { handle: "ada", slug: "renamed", title: "Topology" },
                total: 0,
            },
        });
    });

    await page.route("**/api/v1/posts/post-1/restore", async (route) => {
        expect(route.request().method()).toBe("POST");
        await route.fulfill({ status: 204 });
    });

    await page.getByRole("button", { name: "Delete kuki" }).click();
    await expect(page.getByText("The server's deletion label")).toBeVisible();
    await expect(page.getByText("Topology · 0 kukis left")).toBeVisible();

    await expect(page.getByRole("link", { name: "Back to your track" })).toHaveAttribute(
        "href",
        "/@ada/renamed",
    );

    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page).toHaveURL(/\/p\/post-1$/);

    await expect(
        page.getByRole("heading", { name: "A different way to see a circle" }),
    ).toBeVisible();
});
