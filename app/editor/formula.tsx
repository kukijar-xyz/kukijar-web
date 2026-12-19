import { ErrorToast } from "../components/ui/error-toast";
import { useEffect, useRef, useState } from "react";

export function Formula({ tex }: { tex: string }) {
    const output = useRef<HTMLSpanElement>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const element = output.current;

        if (!element) {
            return;
        }

        let cancelled = false;

        element.textContent = tex;
        setError("");

        if (!tex) {
            return;
        }

        void Promise.all([import("katex"), import("katex/dist/katex.min.css")])
            .then(([katex]) => {
                if (cancelled) {
                    return;
                }

                try {
                    katex.default.render(tex, element, {
                        displayMode: true,
                        trust: false,
                        throwOnError: true,
                    });
                } catch {
                    setError("Check the LaTeX syntax.");
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setError("Couldn’t load the math preview.");
                }
            });

        return () => {
            cancelled = true;
        };
    }, [tex]);

    return (
        <>
            <span
                ref={output}
                role="math"
                className="block min-h-8 desktop:mt-0.5"
                aria-label={tex}
                hidden={!tex || !!error}
            />
            {error && <ErrorToast title="Couldn’t preview the formula">{error}</ErrorToast>}
        </>
    );
}
