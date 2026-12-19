import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { Page, TestInfo } from "@playwright/test";
import references from "../visual/references.json" with { type: "json" };

// Render the supplied design in the same browser as the app, avoiding OS font differences.
export async function renderReference(
    page: Page,
    testInfo: TestInfo,
    name: keyof typeof references,
) {
    const reference = references[name];
    const font = await readFile("tests/visual/inter-reference.woff2");
    const source = await page.context().newPage();

    try {
        await source.setViewportSize(page.viewportSize()!);

        await source.setContent(`<style>
      @font-face { font-family: Inter; src: url(data:font/woff2;base64,${font.toString("base64")}); font-weight: 100 900; }
      body { margin: 0; font: ${reference.font}; color: ${reference.color}; background: ${reference.background}; }
    </style>${reference.html}`);

        if (name.startsWith("cookie-")) {
            // The artboard uses absolute placement; the app pins the notice to the viewport.
            await source.locator("[data-reference]").evaluate((element) => {
                (element as HTMLElement).style.position = "fixed";
            });
        }

        await source.evaluate(() => document.fonts.ready);
        const path = testInfo.snapshotPath(`${name}.png`);

        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, await source.locator("[data-reference]").screenshot());
    } finally {
        await source.close();
    }
}
