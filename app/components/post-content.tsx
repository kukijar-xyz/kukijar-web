import { useEffect, useRef } from "react";

import { useAppContext } from "../context";

export function PostContent({ html }: { html?: string }) {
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
        root.querySelectorAll<HTMLElement>(".math").forEach((el) => {
          const text = el.textContent || "";
          const tex = text
            .replace(/^\\\(|\\\)$/g, "")
            .replace(/^\\\[|\\\]$/g, "");
          katex.render(tex, el, {
            throwOnError: false,
            trust: false,
            displayMode: el.classList.contains("display"),
          });
        });
      });
    }
    root.querySelectorAll("pre").forEach((pre) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = "Copy code";
      b.className = "code-copy";
      const copy = () =>
        void navigator.clipboard
          .writeText(
            pre.querySelector("code")?.textContent || pre.textContent || "",
          )
          .then(
            () => {
              b.textContent = "Copied";
            },
            () => {
              b.textContent = "Select code to copy";
            },
          );
      b.addEventListener("click", copy);
      pre.after(b);
      cleanups.push(() => b.remove());
    });
    return () => {
      cancelled = true;
      cleanups.forEach((f) => f());
    };
  }, [html]);
  useEffect(() => {
    const root = ref.current;
    if (!root) {
      return;
    }
    let cancelled = false;
    const cleanups: (() => void)[] = [];
    if (root.querySelector("code.language-mermaid")) {
      void import("mermaid").then(async ({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: resolvedTheme === "dark" ? "dark" : "neutral",
        });
        for (const code of root.querySelectorAll<HTMLElement>(
          "code.language-mermaid",
        )) {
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
            cleanups.push(() => drawing.remove());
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
    <div
      ref={ref}
      className="prose"
      dangerouslySetInnerHTML={{ __html: html || "" }}
    />
  );
}
