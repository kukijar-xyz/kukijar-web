import { ChevronDown, CircleAlert, LoaderCircle } from "lucide-react";
import { Button } from "../../../components/ui";

const olderButton = "h-13 w-full rounded-none border-t border-line-soft text-ink";

export function ShowOlder({
    next,
    pending,
    failed,
    onLoad,
}: {
    next?: string;
    pending: boolean;
    failed: boolean;
    onLoad: () => void;
}) {
    if (failed) {
        return (
            <div className="flex min-h-13 items-center justify-between gap-2 border-t border-line-soft py-1 pr-2 pl-5">
                <span role="alert" className="flex items-center gap-2 text-sm">
                    <CircleAlert className="flex-none text-danger" size={18} />
                    Couldn’t load older notifications
                </span>
                <Button
                    variant="ghost"
                    className="text-ink underline underline-offset-3"
                    autoFocus
                    onClick={onLoad}
                >
                    Try again
                </Button>
            </div>
        );
    }

    if (pending) {
        return (
            <Button
                variant="ghost"
                className={olderButton + " text-secondary hover:bg-transparent"}
                aria-disabled="true"
            >
                <LoaderCircle className="motion-safe:animate-spin" size={16} />
                Loading older…
            </Button>
        );
    }

    if (!next) {
        return null;
    }

    return (
        <Button variant="ghost" className={olderButton} onClick={onLoad}>
            Show older
            <ChevronDown size={16} />
        </Button>
    );
}
