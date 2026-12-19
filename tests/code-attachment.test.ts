import { describe, expect, it } from "vitest";
import { updateCode } from "../app/editor/code-attachment";

describe("code language selection", () => {
    it.each([
        [
            "javascript",
            'import { useState } from "react";\nexport function App() { return <main>Hello</main>; }',
        ],
        [
            "python",
            "from pathlib import Path\ndef names(folder):\n    return [p.name for p in Path(folder).iterdir()]",
        ],
        ["go", 'package main\nimport "fmt"\nfunc main() {\n fmt.Println("hello")\n}'],
        ["sql", "SELECT name, count(*) FROM users GROUP BY name;"],
    ])("detects %s without application regexes", (language, text) => {
        expect(updateCode({ type: "code", lang_auto: true }, text)).toMatchObject({
            lang: language,
            text,
            lang_auto: true,
        });
    });

    it("keeps a manually selected language, including plain text", () => {
        for (const lang of ["typescript", "plaintext", "js", "custom-language"]) {
            expect(
                updateCode(
                    { type: "code", id: "code-1", lang, lang_auto: false },
                    "SELECT * FROM users;",
                ),
            ).toMatchObject({ id: "code-1", lang, lang_auto: false });
        }
    });

    it("can redetect after a previous automatic choice", () => {
        expect(
            updateCode(
                { type: "code", lang: "python", lang_auto: true },
                "SELECT name, count(*) FROM users GROUP BY name;",
            ).lang,
        ).toBe("sql");
    });

    it("leaves empty code undetected", () => {
        expect(updateCode({ type: "code", lang_auto: true }, "").lang).toBe("");
    });
});
