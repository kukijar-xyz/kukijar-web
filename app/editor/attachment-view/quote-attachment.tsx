import { Trash2 } from "lucide-react";
import type { Block } from "@editor/content";

export function QuoteAttachment({
    block,
    onChange,
    onRemove,
}: {
    block: Block;
    onChange: (patch: Partial<Block>) => void;
    onRemove: () => void;
}) {
    return (
        <div className="editor-quote border-l-3 border-line-strong pl-4 text-body">
            <textarea
                rows={1}
                className="block field-sizing-content w-full resize-none py-0.5 font-serif text-lg leading-normal italic"
                placeholder="Quote"
                aria-label="Quote"
                value={block.text || ""}
                onChange={(event) => onChange({ text: event.target.value })}
            />
            <div className="flex items-center gap-1.5 text-base leading-ui text-secondary desktop:text-sm desktop:leading-ui">
                <span aria-hidden="true">—</span>
                <input
                    className="min-w-0 flex-1 text-ellipsis"
                    aria-label="Quote source"
                    placeholder="Source"
                    value={block.source || ""}
                    onChange={(event) => onChange({ source: event.target.value })}
                />
                <button
                    type="button"
                    className="grid size-11 place-items-center desktop:size-8"
                    aria-label="Remove quote"
                    onClick={onRemove}
                >
                    <Trash2 size={14} />
                </button>
            </div>
        </div>
    );
}
