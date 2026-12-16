import { ErrorToast } from "../components/ui/error-toast";
import { useEffect, useRef, useState } from "react";

export function Formula({
  tex,
  inline = false,
  onValid,
}: {
  tex: string;
  inline?: boolean;
  onValid?: (tex: string) => void;
}) {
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

    if (inline && tex.includes("$")) {
      setError("Enter the expression without dollar signs.");
      return;
    }

    void Promise.all([import("katex"), import("katex/dist/katex.min.css")])
      .then(([katex]) => {
        if (cancelled) {
          return;
        }

        try {
          katex.default.render(tex, element, {
            displayMode: !inline,
            trust: false,
            throwOnError: true,
          });
          onValid?.(tex);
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
  }, [tex, inline, onValid]);

  return (
    <>
      <span
        ref={output}
        role="math"
        aria-label={tex}
        hidden={!tex || (!!error && (!inline || !!onValid))}
      />
      {error && (!inline || onValid) && (
        <ErrorToast title="Couldn’t preview the formula">{error}</ErrorToast>
      )}
    </>
  );
}
