import { Check, X, Trash2, Info } from "lucide-react";
import { Popover } from "radix-ui";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Button, Input, Row, Stack, Status, Textarea } from "../components/ui";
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
  const url = images[block.image_id || ""];
  const [failed, setFailed] = useState(false);
  const change = (patch: Partial<Block>) =>
    updateAttributes({ block: { ...block, ...patch } });
  return (
    <NodeViewWrapper className="my-4" contentEditable={false}>
      <Stack className="gap-2">
        {block.type === "quote" && (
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
          <div className="editor-picture">
            {url && !failed ? (
              <img
                src={url}
                alt={block.alt || ""}
                onError={() => setFailed(true)}
              />
            ) : (
              <Status>
                Picture preview unavailable. The saved picture is preserved.
              </Status>
            )}
            <button
              type="button"
              className="picture-remove"
              aria-label="Remove picture"
              onClick={deleteNode}
            >
              <X size={12} />
            </button>
            <Popover.Root>
              <Popover.Trigger
                className="picture-alt"
                aria-label={block.alt ? "Edit alt text" : "Add alt text"}
              >
                {block.alt && <Check size={11} strokeWidth={3} />} ALT
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  className="picture-description"
                  aria-label="Picture description"
                  align="start"
                  alignOffset={-6}
                  sideOffset={10}
                  collisionPadding={12}
                >
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                    }}
                  >
                    <input
                      aria-label="Describe the picture"
                      placeholder="Describe the picture"
                      maxLength={300}
                      value={block.alt || ""}
                      onChange={(e) => change({ alt: e.target.value })}
                    />
                    <Popover.Close type="submit">Done</Popover.Close>
                  </form>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
        )}
        {(block.type === "formula" || block.type === "diagram") && (
          <div className="editor-notation">
            <div className="notation-source">
              {block.type === "formula" ? (
                <input
                  aria-label="Formula"
                  placeholder="Type a formula, like x^2"
                  spellCheck={false}
                  value={block.tex || ""}
                  onChange={(e) => change({ tex: e.target.value })}
                />
              ) : (
                <textarea
                  aria-label="Diagram"
                  rows={1}
                  wrap="off"
                  spellCheck={false}
                  placeholder="Type a diagram, like A --> B"
                  value={block.text || ""}
                  onChange={(e) => change({ text: e.target.value })}
                />
              )}
              <button
                type="button"
                aria-label={"Remove " + block.type}
                onClick={deleteNode}
              >
                <Trash2 size={14} />
              </button>
            </div>
            {block.type === "formula" ? (
              <Formula tex={block.tex || ""} />
            ) : (
              <Diagram text={block.text || ""} />
            )}
          </div>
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
    if (!text.trim()) {
      return;
    }
    const timer = setTimeout(() => {
      void import("mermaid").then(async ({ default: mermaid }) => {
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          suppressErrorRendering: true,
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
        } catch (reason) {
          if (active) {
            const line =
              reason instanceof Error &&
              reason.message.match(/line (\d+)/i)?.[1];
            setError(
              line
                ? "Can't draw line " + line + " yet."
                : "Can't draw this yet.",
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
        className="diagram-preview"
        data-stale={!!error}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      {error && (
        <div role="status" className="diagram-note">
          <Info size={15} />
          {error}
          {svg && " The last drawing stays until it works."}
        </div>
      )}
    </>
  ) : null;
}
