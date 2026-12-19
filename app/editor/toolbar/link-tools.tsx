import { Unlink, X } from "lucide-react";
import type { RefObject } from "react";
import { Button } from "../../components/ui";

export function LinkTools({
    inputRef,
    address,
    invalid,
    editing,
    toolClass,
    onAddress,
    onApply,
    onRemove,
    onCancel,
}: {
    inputRef: RefObject<HTMLInputElement | null>;
    address: string;
    invalid: boolean;
    // True when the selection already has a link.
    editing: boolean;
    toolClass: string;
    onAddress: (address: string) => void;
    onApply: () => void;
    onRemove: () => void;
    onCancel: () => void;
}) {
    return (
        <>
            <input
                ref={inputRef}
                className="editor-link-address h-11 min-w-0 max-w-70 flex-1 rounded-lg border border-line-strong bg-card px-2.5 text-base leading-ui font-normal text-content desktop:h-9 desktop:text-sm desktop:leading-ui"
                aria-label="Link address"
                placeholder="Paste a link"
                value={address}
                aria-invalid={invalid}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                inputMode="url"
                onChange={(event) => onAddress(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                        event.preventDefault();
                        event.stopPropagation();
                        onApply();
                    }
                }}
            />
            <Button
                type="button"
                variant="ghost"
                className="h-11 flex-none rounded-lg bg-transparent px-2.5 leading-ui text-content hover:bg-transparent desktop:h-9"
                onClick={onApply}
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
                    onClick={onRemove}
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
                onClick={onCancel}
            >
                <X size={16} aria-hidden="true" />
            </Button>
        </>
    );
}
