import { closeHistory } from "@tiptap/pm/history";
import { Check, X, Trash2 } from "lucide-react";
import { Popover } from "radix-ui";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import { Stack, Status, ErrorToast } from "../components/ui";
import { loadMermaid } from "../content/diagram";
import { useAppContext } from "../context";
import { Formula } from "./formula";
import { CodeAttachment } from "./code-attachment";
import type { Block } from "./content";

export const ImageContext = createContext<Record<string, string>>({});

const sourceStyle =
  "min-h-11 min-w-0 flex-1 field-sizing-content resize-none overflow-x-auto py-2.5 font-mono text-base leading-normal desktop:min-h-7 desktop:py-0.5 desktop:text-caption desktop:leading-excerpt";

export function AttachmentView({
  node,
  editor,
  updateAttributes,
  deleteNode,
}: NodeViewProps) {
  // Tiptap delivers node props a microtask later. Controlled inputs need the edit immediately.
  const [block, setBlock] = useState<Block>(node.attrs.block);
  useLayoutEffect(() => setBlock(node.attrs.block), [node.attrs.block]);

  const images = useContext(ImageContext);
  const url = images[block.image_id || ""];
  const [failed, setFailed] = useState(false);

  function change(patch: Partial<Block>) {
    const next = { ...block, ...patch };
    setBlock(next);
    updateAttributes({ block: next });
  }

  function renderPicture() {
    if (url && !failed) {
      return (
        <img
          className="max-h-45 w-auto max-w-full rounded-lg desktop:max-h-50"
          loading="lazy"
          src={url}
          alt={block.alt || ""}
          onError={() => setFailed(true)}
        />
      );
    }

    return (
      <Status error errorTitle="Couldn’t preview the picture">
        The saved picture is preserved.
      </Status>
    );
  }

  function renderEditor() {
    if (block.type === "formula") {
      return (
        <input
          className={sourceStyle}
          aria-label="Formula"
          placeholder="Type a formula, like x^2"
          spellCheck={false}
          value={block.tex || ""}
          onChange={(e) => change({ tex: e.target.value })}
        />
      );
    }

    return (
      <textarea
        className={sourceStyle}
        aria-label="Diagram"
        rows={1}
        wrap="off"
        spellCheck={false}
        placeholder="Type a diagram, like A --> B"
        value={block.text || ""}
        onChange={(e) => change({ text: e.target.value })}
      />
    );
  }

  function renderPreview() {
    if (block.type === "formula") {
      return <Formula tex={block.tex || ""} />;
    }

    return <Diagram text={block.text || ""} />;
  }

  return (
    <NodeViewWrapper
      data-block-id={block.id}
      className="editor-attachment mt-2.5"
      contentEditable={false}
      onFocusCapture={() => editor.view.dispatch(closeHistory(editor.state.tr))}
      onKeyDownCapture={(event: React.KeyboardEvent) => {
        if (
          event.nativeEvent.isComposing ||
          !(event.ctrlKey || event.metaKey)
        ) {
          return;
        }
        const key = event.key.toLowerCase();
        if (key !== "z" && key !== "y") {
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        if (event.shiftKey || key === "y") {
          editor.commands.redo();
        } else {
          editor.commands.undo();
        }
      }}
    >
      <Stack className="gap-2">
        {block.type === "code" && (
          <CodeAttachment
            block={block}
            onChange={change}
            onRemove={deleteNode}
          />
        )}
        {block.type === "quote" && (
          <div className="editor-quote border-l-3 border-line-strong pl-4 text-body">
            <textarea
              rows={1}
              className="block field-sizing-content w-full resize-none py-0.5 font-serif text-lg leading-normal italic"
              placeholder="Quote"
              aria-label="Quote"
              value={block.text || ""}
              onChange={(e) => change({ text: e.target.value })}
            />
            <div className="flex items-center gap-1.5 text-base leading-ui text-secondary desktop:text-sm desktop:leading-ui">
              <span aria-hidden="true">—</span>
              <input
                className="min-w-0 flex-1 text-ellipsis"
                aria-label="Quote source"
                placeholder="Source"
                value={block.source || ""}
                onChange={(e) => change({ source: e.target.value })}
              />
              <button
                type="button"
                className="grid size-11 place-items-center desktop:size-8"
                aria-label="Remove quote"
                onClick={deleteNode}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        )}
        {block.type === "picture" && (
          <div className="editor-picture relative min-h-10 w-fit max-w-full min-w-22">
            {renderPicture()}
            <button
              type="button"
              className="top-1.5 right-1.5 rounded-full"
              aria-label="Remove picture"
              onClick={deleteNode}
            >
              <X size={12} />
            </button>
            <Popover.Root>
              <Popover.Trigger
                className="bottom-1.5 left-1.5 rounded-md px-2"
                aria-label={block.alt ? "Edit alt text" : "Add alt text"}
              >
                {block.alt && <Check size={11} strokeWidth={3} />} ALT
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  className="z-60 w-75 max-w-[calc(100vw-24px)] rounded-input border border-line bg-card shadow-[0_8px_24px_rgb(var(--shade)/14%)] desktop:w-70"
                  aria-label="Picture description"
                  align="start"
                  alignOffset={-6}
                  sideOffset={6}
                  collisionPadding={12}
                >
                  <form
                    className="flex items-center pr-0.5 pl-2.5 desktop:gap-0.5 desktop:py-1 desktop:pr-1"
                    onSubmit={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                    }}
                  >
                    <input
                      className="min-w-0 flex-1 text-base leading-ui desktop:text-sm desktop:leading-ui"
                      aria-label="Describe the picture"
                      placeholder="Describe the picture"
                      maxLength={300}
                      value={block.alt || ""}
                      onChange={(e) => change({ alt: e.target.value })}
                    />
                    <Popover.Close
                      className="h-11 px-2.5 text-sm leading-ui font-semibold desktop:h-7 desktop:px-2 desktop:text-caption"
                      type="submit"
                    >
                      Done
                    </Popover.Close>
                  </form>
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
        )}
        {(block.type === "formula" || block.type === "diagram") && (
          <div className="editor-notation">
            <div className="notation-source flex items-start gap-1.5 text-secondary">
              {renderEditor()}
              <button
                type="button"
                className="grid size-11 flex-none place-items-center max-desktop:-mr-2 desktop:size-7"
                aria-label={"Remove " + block.type}
                onClick={deleteNode}
              >
                <Trash2 size={14} />
              </button>
            </div>
            {renderPreview()}
          </div>
        )}
      </Stack>
    </NodeViewWrapper>
  );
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
      void loadMermaid(resolvedTheme, text).then(async (mermaid) => {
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
