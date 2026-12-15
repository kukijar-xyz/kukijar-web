import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import {
  Button,
  Field,
  Input,
  Popover,
  Row,
  Stack,
  Status,
  Textarea,
} from "../components/ui";
import { useAppContext } from "../context";
import { CodeAttachment } from "./code-attachment";
import type { Block } from "./content";
export const ImageContext = createContext<Record<string, string>>({});
export function AttachmentView({
  node,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  const block = node.attrs.block as Block;
  const images = useContext(ImageContext);
  const change = (patch: Partial<Block>) =>
    updateAttributes({ block: { ...block, ...patch } });
  return (
    <NodeViewWrapper className="my-4" contentEditable={false}>
      <Stack className="gap-2">
        {block.type !== "code" && (
          <Row className="justify-between">
            <span className="text-xs capitalize text-muted">{block.type}</span>
            <Button
              type="button"
              variant="ghost"
              size="small"
              onClick={deleteNode}
              aria-label={"Remove " + block.type}
            >
              Remove
            </Button>
          </Row>
        )}
        {block.type === "code" && (
          <CodeAttachment
            block={block}
            onChange={(block) => updateAttributes({ block })}
            onRemove={deleteNode}
          />
        )}
        {block.type === "quote" && (
          <>
            <Textarea
              aria-label="Quote"
              className="font-serif"
              value={block.text || ""}
              onChange={(e) => change({ text: e.target.value })}
            />
            <Input
              aria-label="Quote source"
              placeholder="Source"
              value={block.source || ""}
              onChange={(e) => change({ source: e.target.value })}
            />
          </>
        )}
        {block.type === "picture" && (
          <>
            <div className="relative w-fit">
              {images[block.image_id || ""] ? (
                <img
                  src={images[block.image_id || ""]}
                  alt={block.alt || ""}
                  className="max-h-48 max-w-full rounded-lg object-contain"
                />
              ) : (
                <Status>
                  Picture preview unavailable. The saved picture is preserved.
                </Status>
              )}
              <Popover
                label="Picture description"
                trigger={
                  <Button
                    type="button"
                    size="small"
                    variant="secondary"
                    aria-label={block.alt ? "Edit alt text" : "Add alt text"}
                  >
                    {block.alt ? "✓ ALT" : "ALT"}
                  </Button>
                }
              >
                <Field id={"alt-" + block.id} label="Describe the picture">
                  <Textarea
                    id={"alt-" + block.id}
                    value={block.alt || ""}
                    maxLength={300}
                    onChange={(e) => change({ alt: e.target.value })}
                  />
                </Field>
              </Popover>
            </div>
          </>
        )}
        {block.type === "formula" && (
          <>
            <Input
              aria-label="Formula"
              placeholder="Type a formula, like x^2"
              className="font-mono"
              value={block.tex || ""}
              onChange={(e) => change({ tex: e.target.value })}
            />
            <Formula tex={block.tex || ""} />
          </>
        )}
        {block.type === "diagram" && (
          <>
            <Textarea
              aria-label="Diagram"
              className="font-mono"
              placeholder="Type a diagram, like flowchart LR; A --> B"
              value={block.text || ""}
              onChange={(e) => change({ text: e.target.value })}
            />
            <Diagram text={block.text || ""} />
          </>
        )}
      </Stack>
    </NodeViewWrapper>
  );
}
export function Formula({ tex }: { tex: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void Promise.all([
      import("katex"),
      import("katex/dist/katex.min.css"),
    ]).then(([katex]) => {
      if (!active || !ref.current) {
        return;
      }
      try {
        katex.default.render(tex, ref.current, {
          displayMode: true,
          throwOnError: true,
          trust: false,
        });
        setError("");
      } catch {
        setError("The formula isn't ready to draw yet.");
      }
    });
    return () => {
      active = false;
    };
  }, [tex]);
  return tex ? (
    <>
      <div ref={ref} role="math" aria-label={tex} />
      <Status>{error}</Status>
    </>
  ) : null;
}
export function Diagram({ text }: { text: string }) {
  const { resolvedTheme } = useAppContext();
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      void import("mermaid").then(async ({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: resolvedTheme === "dark" ? "dark" : "neutral",
        });
        try {
          const out = await mermaid.render(
            "preview-" + crypto.randomUUID(),
            text,
          );
          if (active) {
            setSvg(out.svg);
            setError("");
          }
        } catch {
          if (active) {
            setError(
              "Can't draw this yet. The last drawing stays until it works.",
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
  return text ? (
    <>
      <div
        role="img"
        aria-label={"Diagram: " + text}
        className={
          error ? "max-h-64 overflow-auto opacity-45" : "max-h-64 overflow-auto"
        }
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <Status>{error}</Status>
    </>
  ) : null;
}
