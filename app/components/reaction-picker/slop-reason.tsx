import { X } from "lucide-react";
import { Button, Input } from "@components/ui";

export function SlopReason({
    reason,
    pending,
    onChange,
    onSend,
    onCancel,
}: {
    reason: string;
    pending: boolean;
    onChange: (reason: string) => void;
    onSend: () => void;
    onCancel: () => void;
}) {
    return (
        <form
            className="reaction-reason order-10 flex basis-full items-center gap-2 text-caption"
            onSubmit={(event) => {
                event.preventDefault();

                if (reason.trim() && !pending) {
                    onSend();
                }
            }}
        >
            <label className="flex flex-1 flex-wrap items-center gap-2">
                Why is this slop?
                <Input
                    className="min-w-0 flex-[1_1_220px]"
                    autoFocus
                    required
                    disabled={pending}
                    value={reason}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder="Required. Only the author and moderators see it."
                />
            </label>
            <Button type="submit" disabled={!reason.trim() || pending}>
                Send
            </Button>
            <Button
                type="button"
                disabled={pending}
                aria-label="Cancel reaction"
                onClick={onCancel}
            >
                <X size={16} />
            </Button>
        </form>
    );
}
