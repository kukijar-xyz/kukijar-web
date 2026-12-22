import { ErrorToast } from "@components/ui/error-toast";
import type { Editor } from "@tiptap/react";
import { Toolbar } from "radix-ui";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@components/ui/cn";
import { FormatTools, type Tool } from "./format-tools";
import { linkAddress } from "./link-address";
import { LinkTools } from "./link-tools";

export function EditorToolbar({
    editor,
    children,
    tools,
    actions,
}: {
    editor: Editor;
    children?: ReactNode;
    tools?: Tool[];
    actions?: ReactNode;
}) {
    const [linking, setLinking] = useState(false);
    const [address, setAddress] = useState("");
    const [error, setError] = useState("");
    const [editing, setEditing] = useState(false);
    const input = useRef<HTMLInputElement>(null);
    const controls = useRef<HTMLDivElement>(null);
    const selection = useRef({ from: 0, to: 0 });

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

    const removeLink = () => {
        editor.chain().focus().setTextSelection(selection.current).unsetLink().run();
        setLinking(false);
        setError("");
    };

    const toolClass = cn(
        "editor-tool size-11 flex-none rounded-lg bg-transparent p-0 text-body aria-pressed:bg-line hover:bg-line-soft desktop:size-9",
        children && "max-[387px]:w-auto max-[387px]:min-w-0 max-[387px]:flex-1",
    );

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
                    if (event.target instanceof Element && event.target.closest(".editor-tool")) {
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
                {linking ? (
                    <LinkTools
                        inputRef={input}
                        address={address}
                        invalid={!!error}
                        editing={editing}
                        toolClass={toolClass}
                        onAddress={(value) => {
                            setAddress(value);
                            setError("");
                        }}
                        onApply={apply}
                        onRemove={removeLink}
                        onCancel={cancel}
                    />
                ) : (
                    <FormatTools
                        editor={editor}
                        toolClass={toolClass}
                        onLink={openLink}
                        tools={tools}
                    />
                )}
            </Toolbar.Root>
            {actions}
            {error && (
                <ErrorToast title="Couldn’t add the link" onDismiss={() => setError("")}>
                    {error}
                </ErrorToast>
            )}
        </div>
    );
}
