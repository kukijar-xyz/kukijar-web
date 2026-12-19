import { test, expect } from "@playwright/test";

for (const theme of ["light", "dark"] as const) {
    test("attachment carets stay visible in " + theme, async ({ page }) => {
        await page.emulateMedia({ colorScheme: theme });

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

        for (const name of ["Code", "Formula", "Quote", "Diagram"]) {
            await page.getByRole("button", { name: /Add a quote/ }).click();
            await page.getByRole("menuitem", { name, exact: true }).click();
            const input = page.getByLabel(name, { exact: true });

            await expect(input).toBeFocused();
            await page.keyboard.type("abc");

            const style = await input.evaluate((el) => {
                const caret = el.querySelector(".cm-line") || el;

                return {
                    color: getComputedStyle(caret).color,
                    caret: getComputedStyle(caret).caretColor,
                    selection: getComputedStyle(caret, "::selection").backgroundColor,
                };
            });

            expect(style.caret).toBe(style.color);
            expect(style.selection).not.toBe("rgba(0, 0, 0, 0)");
            await input.click();
            await page.keyboard.press("ArrowLeft");
            await page.keyboard.type("y");
            await expect(input).toBeFocused();
            await page.getByRole("button", { name: "Remove " + name.toLowerCase() }).click();
        }
    });
}
