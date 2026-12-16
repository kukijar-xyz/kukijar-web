import {
  NodeViewWrapper,
  type Editor,
  type NodeViewProps,
} from "@tiptap/react";
import { Superscript, Trash2, X } from "lucide-react";
import { Popover, Toolbar } from "radix-ui";
import { useRef, useState } from "react";
import { Button, Input } from "../components/ui";
import { Formula } from "./formula";

export function InlineMathView({ editor, node, getPos }: NodeViewProps) {
  return (
    <NodeViewWrapper as="span" contentEditable={false}>
      <InlineMath editor={editor} tex={node.attrs.tex} getPos={getPos} />
    </NodeViewWrapper>
  );
}

export function InlineMath({
  editor,
  tex,
  getPos,
}: {
  editor: Editor;
  tex?: string;
  getPos?: () => number | undefined;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState("");
  const [valid, setValid] = useState("");
  const selection = useRef({ from: 0, to: 0 });
  const expression = source.trim();

  function changeOpen(next: boolean) {
    if (next) {
      const { from, to } = editor.state.selection;
      selection.current = { from, to };
      setSource(tex ?? editor.state.doc.textBetween(from, to, " "));
      setValid("");
    }

    setOpen(next);
  }

  function apply(remove = false) {
    let range = selection.current;
    if (getPos) {
      const pos = getPos();
      if (pos === undefined) {
        return;
      }
      range = { from: pos, to: pos + 1 };
    }

    const chain = editor.chain().focus();
    if (remove) {
      chain.deleteRange(range).run();
    } else {
      chain
        .insertContentAt(range, {
          type: "inlineFormula",
          attrs: { tex: expression },
        })
        .run();
    }

    setOpen(false);
  }

  function trigger() {
    if (getPos) {
      return (
        <button
          type="button"
          className="inline-expression"
          aria-label={"Edit inline math: " + tex}
        >
          <Formula inline tex={tex || ""} />
        </button>
      );
    }

    return (
      <Toolbar.Button asChild>
        <Button
          type="button"
          variant="ghost"
          className="editor-tool"
          aria-label="Inline math"
          title="Inline math"
        >
          <Superscript size={18} aria-hidden="true" />
        </Button>
      </Toolbar.Button>
    );
  }

  return (
    <Popover.Root open={open} onOpenChange={changeOpen}>
      <Popover.Trigger asChild>{trigger()}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="math-popover"
          aria-label="Inline math"
          side="top"
          sideOffset={8}
          collisionPadding={12}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
            input.current?.select();
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onEscapeKeyDown={() => editor.commands.focus()}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              event.stopPropagation();
              if (expression && expression === valid) {
                apply();
              }
            }}
          >
            <header>
              <strong>Inline math</strong>
              <Popover.Close asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Cancel inline math"
                  onClick={() => editor.commands.focus()}
                >
                  <X size={16} />
                </Button>
              </Popover.Close>
            </header>
            <Input
              ref={input}
              aria-label="LaTeX expression"
              placeholder="e.g. x^2 + y^2"
              value={source}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              onChange={(event) => setSource(event.target.value)}
            />
            <div className="math-preview">
              <Formula
                inline
                key={expression}
                tex={expression}
                onValid={setValid}
              />
            </div>
            <footer>
              {getPos && (
                <Button
                  type="button"
                  variant="ghost"
                  aria-label="Remove inline math"
                  onClick={() => apply(true)}
                >
                  <Trash2 size={16} />
                </Button>
              )}
              <Button
                type="submit"
                variant="primary"
                disabled={!expression || valid !== expression}
              >
                {getPos ? "Save" : "Insert"}
              </Button>
            </footer>
          </form>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
