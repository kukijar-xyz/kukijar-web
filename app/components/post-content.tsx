import { useEffect, useRef, useState } from "react";

import { ErrorToast } from "./ui/error-toast";
import { loadMermaid } from "../content/diagram";
import { useAppContext } from "../context";

export function PostContent({ html }: { html?: string }) {
    const [copyFailure, setCopyFailure] = useState(0);
    const { resolvedTheme } = useAppContext();
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const root = ref.current;

        if (!root) {
            return;
        }

        let cancelled = false;
        const cleanups: (() => void)[] = [];

        if (root.querySelector(".math")) {
            void import("katex").then(({ default: katex }) => {
                if (cancelled) {
                    return;
                }

                void import("katex/dist/katex.min.css");

                root.querySelectorAll<HTMLElement>(".math").forEach((element) => {
                    const text = element.textContent || "";

                    cleanups.push(() => {
                        element.textContent = text;
                    });

                    const tex = text.replace(/^\\\(|\\\)$/g, "").replace(/^\\\[|\\\]$/g, "");

                    katex.render(tex, element, {
                        throwOnError: false,
                        trust: false,
                        displayMode: element.classList.contains("display"),
                    });
                });
            });
        }

        root.querySelectorAll("pre").forEach((pre) => {
            const code = pre.querySelector("code");
            const toolbar = document.createElement("div");

            toolbar.className = "code-toolbar";
            const language = document.createElement("span");

            language.textContent =
                pre.closest<HTMLElement>(".code")?.dataset.lang ||
                Array.from(code?.classList || [])
                    .find((name) => name.startsWith("language-"))
                    ?.slice(9) ||
                "";

            const copy = document.createElement("button");

            copy.type = "button";
            copy.textContent = "copy";
            copy.setAttribute("aria-label", "Copy code");
            copy.setAttribute("aria-live", "polite");

            copy.onclick = async () => {
                try {
                    await navigator.clipboard.writeText(code?.textContent || pre.textContent || "");
                    setCopyFailure(0);
                    copy.textContent = "Copied";
                } catch {
                    setCopyFailure((count) => count + 1);
                }
            };

            toolbar.append(language, copy);
            pre.before(toolbar);
            cleanups.push(() => toolbar.remove());
        });

        return () => {
            cancelled = true;
            cleanups.forEach((cleanup) => cleanup());
        };
    }, [html]);

    useEffect(() => {
        const root = ref.current;

        if (!root) {
            return;
        }

        let cancelled = false;
        const cleanups: (() => void)[] = [];

        const diagrams = root.querySelectorAll<HTMLElement>(
            '.code[data-lang="mermaid"] pre code, code.language-mermaid',
        );

        if (diagrams.length) {
            void loadMermaid(resolvedTheme).then(async (mermaid) => {
                for (const code of diagrams) {
                    const pre = code.closest("pre");

                    if (!pre || cancelled) {
                        continue;
                    }

                    try {
                        const { svg } = await mermaid.render(
                            "diagram-" + crypto.randomUUID(),
                            code.textContent || "",
                        );

                        if (cancelled) {
                            break;
                        }

                        const drawing = document.createElement("div");

                        drawing.innerHTML = svg;
                        drawing.setAttribute("role", "img");
                        drawing.setAttribute("aria-label", "Diagram: " + code.textContent);
                        pre.after(drawing);
                        pre.hidden = true;

                        cleanups.push(() => {
                            pre.hidden = false;
                            drawing.remove();
                        });
                    } catch {
                        /* Source remains readable if a diagram is invalid. */
                    }
                }
            });
        }

        return () => {
            cancelled = true;
            cleanups.forEach((cleanup) => cleanup());
        };
    }, [html, resolvedTheme]);

    // Only sanitized HTML returned by the Go API is accepted here.
    return (
        <>
            {copyFailure > 0 && <ErrorToast key={copyFailure} title="Couldn’t copy the code" />}
            <div
                ref={ref}
                className="prose"
                dangerouslySetInnerHTML={{
                    __html: html?.replaceAll("<img ", '<img loading="lazy" ') || "",
                }}
            />
        </>
    );
}
