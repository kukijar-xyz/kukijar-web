import { closeHistory } from "@tiptap/pm/history";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { GripVertical } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { Stack } from "@components/ui";
import { attachmentKeys } from "@editor/attachment-keys";
import { CodeAttachment } from "@editor/code-attachment";
import type { Block } from "@editor/content";
import { NotationAttachment } from "./notation-attachment";
import { PictureAttachment } from "./picture-attachment";
import { QuoteAttachment } from "./quote-attachment";

export function AttachmentView({ node, editor, getPos, updateAttributes }: NodeViewProps) {
    // Tiptap delivers node props a microtask later. Controlled inputs need the edit immediately.
    const [block, setBlock] = useState<Block>(node.attrs.block);

    useLayoutEffect(() => setBlock(node.attrs.block), [node.attrs.block]);

    function change(patch: Partial<Block>) {
        const next = { ...block, ...patch };

        setBlock(next);
        updateAttributes({ block: next });
    }

    const { handleKey, remove } = attachmentKeys({ editor, getPos, node, block });

    return (
        <NodeViewWrapper
            data-block-id={block.id}
            className="editor-attachment group relative mt-2.5"
            contentEditable={false}
            onFocusCapture={() => editor.view.dispatch(closeHistory(editor.state.tr))}
            onKeyDownCapture={handleKey}
        >
            <span
                data-drag-handle=""
                title="Drag to move · Alt + ↑ / ↓"
                aria-hidden="true"
                className="absolute top-0 right-full hidden h-8 w-4 cursor-grab items-center text-muted opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 desktop:flex"
            >
                <GripVertical size={14} />
            </span>
            <Stack className="gap-2">
                {block.type === "code" && (
                    <CodeAttachment block={block} onChange={change} onRemove={remove} />
                )}
                {block.type === "quote" && (
                    <QuoteAttachment block={block} onChange={change} onRemove={remove} />
                )}
                {block.type === "picture" && (
                    <PictureAttachment block={block} onChange={change} onRemove={remove} />
                )}
                {(block.type === "formula" || block.type === "diagram") && (
                    <NotationAttachment block={block} onChange={change} onRemove={remove} />
                )}
            </Stack>
        </NodeViewWrapper>
    );
}
