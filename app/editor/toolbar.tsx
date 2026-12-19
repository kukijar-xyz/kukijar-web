import { ErrorToast } from "../components/ui/error-toast";
import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import {
  Bold,
  Italic,
  Link2,
  List,
  Code,
  Superscript,
  Unlink,
  X,
} from "lucide-react";
import { Toolbar } from "radix-ui";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "../components/ui/cn";
import { Button } from "../components/ui";

function linkAddress(value: string) {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return null;
  }

  try {
    const url = new URL(
      /^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`,
    );
    if (
      ["http:", "https:"].includes(url.protocol) &&
      url.hostname &&
      !url.username &&
      !url.password
    ) {
      return url.href;
    }

    return null;
  } catch {
    return null;
  }
}

export function EditorToolbar({
  editor,
  children,
}: {
  editor: Editor;
  children?: ReactNode;
}) {
  const [linking, setLinking] = useState(false);
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const selection = useRef({ from: 0, to: 0 });
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor.isActive("bold"),
      italic: editor.isActive("italic"),
      list: editor.isActive("bulletList"),
      code: editor.isActive("code"),
      math:
        !!editor.schema.marks.inlineFormula && editor.isActive("inlineFormula"),
      link: editor.isActive("link"),
    }),
  });
  const openLink = useCallback(() => {
    const existing = editor.isActive("link");
    if (existing) {
      editor.commands.extendMarkRange("link");
    }

    const { from, to } = editor.state.selection;
    selection.current = { from, to };
    setEditing(existing);
    setAddress(existing ? String(editor.getAttributes("link").href || "") : "");
    setError("");
    setLinking(true);
  }, [editor]);
  useEffect(() => {
    const element = editor.view.dom;
    const shortcut = (event: KeyboardEvent) => {
      if (
        event.target === element &&
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k" &&
        !event.isComposing
      ) {
        event.preventDefault();
        openLink();
      }
    };
    element.addEventListener("keydown", shortcut);

    return () => element.removeEventListener("keydown", shortcut);
  }, [editor, openLink]);
  useEffect(() => {
    if (linking) {
      input.current?.focus();
      input.current?.select();
    }
  }, [linking]);
  useEffect(() => {
    if (!linking) {
      return;
    }

    const dismiss = (event: PointerEvent) => {
      if (
        event.target instanceof Element &&
        !event.target.closest(".error-toast") &&
        !controls.current?.contains(event.target)
      ) {
        setLinking(false);
        setError("");
      }
    };
    document.addEventListener("pointerdown", dismiss);

    return () => document.removeEventListener("pointerdown", dismiss);
  }, [linking]);
  const cancel = () => {
    setLinking(false);
    setError("");
    editor.chain().focus().setTextSelection(selection.current).run();
  };
  const apply = () => {
    const href = linkAddress(address);
    if (!href) {
      setError("Enter a valid http or https link.");
      input.current?.focus();

      return;
    }

    const chain = editor.chain().focus().setTextSelection(selection.current);
    if (selection.current.from === selection.current.to) {
      chain
        .insertContent({
          type: "text",
          text: href,
          marks: [{ type: "link", attrs: { href } }],
        })
        .command(({ tr: transaction }) => {
          transaction.removeStoredMark(editor.schema.marks.link);

          return true;
        })
        .run();
    } else {
      chain.setLink({ href }).run();
    }

    setLinking(false);
    setError("");
  };

  const toolClass = cn(
    "editor-tool size-11 flex-none rounded-lg bg-transparent p-0 text-body aria-pressed:bg-line hover:bg-line-soft desktop:size-9",
    children && "max-[387px]:w-auto max-[387px]:min-w-0 max-[387px]:flex-1",
  );

  function renderTools() {
    if (linking) {
      return (
        <>
          <input
            ref={input}
            className="editor-link-address h-11 min-w-0 max-w-70 flex-1 rounded-lg border border-line-strong bg-card px-2.5 text-base leading-ui font-normal text-content desktop:h-9 desktop:text-sm desktop:leading-ui"
            aria-label="Link address"
            placeholder="Paste a link"
            value={address}
            aria-invalid={!!error}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            inputMode="url"
            onChange={(event) => {
              setAddress(event.target.value);
              setError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.stopPropagation();
                apply();
              }
            }}
          />
          <Button
            type="button"
            variant="ghost"
            className="h-11 flex-none rounded-lg bg-transparent px-2.5 leading-ui text-content hover:bg-transparent desktop:h-9"
            onClick={apply}
          >
            {editing ? "Save link" : "Add link"}
          </Button>
          {editing && (
            <Button
              type="button"
              variant="ghost"
              className={toolClass}
              aria-label="Remove link"
              title="Remove link"
              onClick={() => {
                editor
                  .chain()
                  .focus()
                  .setTextSelection(selection.current)
                  .unsetLink()
                  .run();
                setLinking(false);
                setError("");
              }}
            >
              <Unlink size={18} aria-hidden="true" />
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            className={toolClass}
            aria-label="Cancel link"
            title="Cancel link"
            onClick={cancel}
          >
            <X size={16} aria-hidden="true" />
          </Button>
        </>
      );
    }

    return (
      <>
        <Toolbar.Button asChild>
          <Button
            type="button"
            variant="ghost"
            className={toolClass}
            aria-label="Bold"
            title="Bold"
            aria-pressed={active.bold}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold size={18} aria-hidden="true" />
          </Button>
        </Toolbar.Button>
        <Toolbar.Button asChild>
          <Button
            type="button"
            variant="ghost"
            className={toolClass}
            aria-label="Italic"
            title="Italic"
            aria-pressed={active.italic}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic size={18} aria-hidden="true" />
          </Button>
        </Toolbar.Button>
        <Toolbar.Button asChild>
          <Button
            type="button"
            variant="ghost"
            className={toolClass}
            aria-label="Link"
            title="Link (Ctrl/⌘ K)"
            aria-pressed={active.link}
            onClick={openLink}
          >
            <Link2 size={18} aria-hidden="true" />
          </Button>
        </Toolbar.Button>
        <Toolbar.Button asChild>
          <Button
            type="button"
            variant="ghost"
            className={toolClass}
            aria-label="List"
            title="List"
            aria-pressed={active.list}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List size={18} aria-hidden="true" />
          </Button>
        </Toolbar.Button>
        <Toolbar.Button asChild>
          <Button
            type="button"
            variant="ghost"
            className={toolClass}
            aria-label="Code in a sentence"
            title="Code in a sentence"
            aria-pressed={active.code}
            onClick={() => editor.chain().focus().toggleCode().run()}
          >
            <Code size={18} aria-hidden="true" />
          </Button>
        </Toolbar.Button>
        {editor.schema.marks.inlineFormula && (
          <Toolbar.Button asChild>
            <Button
              type="button"
              variant="ghost"
              className={toolClass}
              aria-label="Inline math"
              title="Inline math"
              aria-pressed={active.math}
              onClick={() =>
                editor.chain().focus().toggleMark("inlineFormula").run()
              }
            >
              <Superscript size={18} aria-hidden />
            </Button>
          </Toolbar.Button>
        )}
      </>
    );
  }

  return (
    <div className="editor-controls" ref={controls}>
      <Toolbar.Root
        className={cn(
          "mt-0.5 flex items-center gap-0.5",
          children &&
            "max-desktop:mt-0 max-desktop:h-14 max-desktop:gap-1.5 max-[387px]:gap-px",
        )}
        aria-label="Add and format"
        onMouseDown={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest(".editor-tool")
          ) {
            event.preventDefault();
          }
        }}
        onKeyDown={(event) => {
          if (linking && event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            cancel();
          }
        }}
      >
        {children && (
          <>
            {children}
            <Toolbar.Separator className="mx-1.5 h-5.5 w-px flex-none bg-line desktop:mx-2" />
          </>
        )}
        {renderTools()}
      </Toolbar.Root>
      {error && (
        <ErrorToast
          title="Couldn’t add the link"
          onDismiss={() => setError("")}
        >
          {error}
        </ErrorToast>
      )}
    </div>
  );
}
