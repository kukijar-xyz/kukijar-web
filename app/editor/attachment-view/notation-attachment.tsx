import { Trash2 } from "lucide-react";
import type { Block } from "@editor/content";
import { Formula } from "@editor/formula";
import { Diagram } from "./diagram";

const sourceStyle =
    "min-h-11 min-w-0 flex-1 field-sizing-content resize-none overflow-x-auto py-2.5 font-mono text-base leading-normal desktop:min-h-7 desktop:py-0.5 desktop:text-caption desktop:leading-excerpt";

// A formula or a diagram: the source on top, the drawing under it.
export function NotationAttachment({
    block,
    onChange,
    onRemove,
}: {
    block: Block;
    onChange: (patch: Partial<Block>) => void;
    onRemove: () => void;
}) {
    return (
        <div className="editor-notation">
            <div className="notation-source flex items-start gap-1.5 text-secondary">
                {block.type === "formula" ? (
                    <input
                        className={sourceStyle}
                        aria-label="Formula"
                        placeholder="Type a formula, like x^2"
                        spellCheck={false}
                        value={block.tex || ""}
                        onChange={(event) => onChange({ tex: event.target.value })}
                    />
                ) : (
                    <textarea
                        className={sourceStyle}
                        aria-label="Diagram"
                        rows={1}
                        wrap="off"
                        spellCheck={false}
                        placeholder="Type a diagram, like A --> B"
                        value={block.text || ""}
                        onChange={(event) => onChange({ text: event.target.value })}
                    />
                )}
                <button
                    type="button"
                    className="grid size-11 flex-none place-items-center max-desktop:-mr-2 desktop:size-7"
                    aria-label={"Remove " + block.type}
                    onClick={onRemove}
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
    );
}
