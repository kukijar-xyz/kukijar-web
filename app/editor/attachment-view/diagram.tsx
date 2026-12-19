import { useEffect, useState } from "react";
import { ErrorToast } from "../../components/ui";
import { loadMermaid } from "../../content/diagram";
import { useAppContext } from "../../context";

export function Diagram({ text }: { text: string }) {
    const { resolvedTheme } = useAppContext();
    const [svg, setSvg] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        if (!text.trim()) {
            return;
        }

        const timer = setTimeout(() => {
            void loadMermaid(resolvedTheme, text).then(async (mermaid) => {
                try {
                    const out = await mermaid.render("preview-" + crypto.randomUUID(), text);

                    if (active) {
                        setSvg(out.svg);
                        setError("");
                    }
                } catch (reason) {
                    if (active) {
                        const line =
                            reason instanceof Error && reason.message.match(/line (\d+)/i)?.[1];

                        setError(
                            line ? "Can't draw line " + line + " yet." : "Can't draw this yet.",
                        );
                    }
                }
            });
        }, 350);

        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [text, resolvedTheme]);

    if (text) {
        return (
            <>
                <div
                    role="img"
                    aria-label={"Diagram: " + text}
                    className="diagram-preview mt-2.5"
                    data-stale={!!error}
                    dangerouslySetInnerHTML={{ __html: svg }}
                />
                {error && (
                    <ErrorToast title="Couldn’t preview the diagram">
                        {error}
                        {svg && " The last drawing stays until it works."}
                    </ErrorToast>
                )}
            </>
        );
    }

    return null;
}
