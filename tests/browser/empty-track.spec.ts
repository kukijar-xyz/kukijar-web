import { expect, test } from "@playwright/test";

for (const theme of ["light", "dark"] as const) {
    const backgrounds = {
        light: "rgb(251, 250, 247)",
        dark: "rgb(24, 24, 28)",
    };

    for (const viewer of ["owner", "reader", "guest"]) {
        test(`empty track card for ${viewer} in ${theme} mode`, async ({ page, baseURL }) => {
            const url = baseURL!;

            await page.context().addCookies([{ name: "kk_notice", value: "1", url }]);

            if (viewer !== "guest") {
                await page.context().addCookies([{ name: "kk_at", value: "fixture-session", url }]);
            }

            await page.emulateMedia({ colorScheme: theme });
            let handle = "tom";

            if (viewer === "owner") {
                handle = "ada";
            }

            await page.goto(`/@${handle}/operating-systems`);
            const card = page.locator(".track-empty");

            await expect(card.getByRole("heading")).toHaveText("No kukis on Operating Systems yet");

            if (viewer === "owner") {
                await expect(card).toContainText(
                    "Each kuki shows here and in your followers’ feeds.",
                );
            } else {
                await expect(card).not.toContainText("Post what you learn");
            }

            await expect(card).toHaveCSS("border-style", "dashed");
            await expect(card).toHaveCSS("background-color", backgrounds[theme]);
            await expect(card.locator("svg")).toHaveCSS("width", "24px");

            for (const [width, padding, font] of [
                [1280, "40px 24px", "18px"],
                [390, "28px 16px", "17px"],
            ] as const) {
                await page.setViewportSize({ width, height: 844 });
                await expect(card).toHaveCSS("padding", padding);
                await expect(card.getByRole("heading")).toHaveCSS("font-size", font);

                await expect(
                    page.getByRole("link", { name: "Roadmap", exact: true }),
                ).toBeVisible();
            }

            await page.getByRole("link", { name: "Roadmap", exact: true }).click();
            const roadmap = page.locator(".roadmap-empty");
            const create = roadmap.getByRole("link", { name: "Create roadmap" });

            for (const width of [390, 1280]) {
                await page.setViewportSize({ width, height: 844 });
                await expect(roadmap).toHaveCSS("background-color", backgrounds[theme]);
                await expect(roadmap).toHaveCSS("border-style", "dashed");

                if (viewer === "owner") {
                    await expect(create).toBeVisible();
                    await expect(roadmap).toContainText("Plan this track as steps");
                } else {
                    await expect(create).toHaveCount(0);
                    await expect(roadmap).toHaveText("No roadmap yet.");
                }
            }
        });
    }

    test(`empty lists and chapter cards use the ${theme} tint`, async ({ page, baseURL }) => {
        await page.context().addCookies([
            { name: "kk_at", value: "fixture-session", url: baseURL! },
            { name: "kk_notice", value: "1", url: baseURL! },
        ]);

        await page.emulateMedia({ colorScheme: theme });

        for (const path of [
            "/drafts",
            "/invites",
            "/search?q=missing",
            "/reads/designing-data-intensive-applications/7",
        ]) {
            await page.goto(path);
            const card = page.locator(".empty-state");

            for (const width of [1280, 390]) {
                await page.setViewportSize({ width, height: 844 });
                await expect(card).toBeVisible();
                await expect(card).toHaveCSS("background-color", backgrounds[theme]);
                await expect(card).toHaveCSS("border-style", "dashed");
                expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
            }
        }
    });
}
