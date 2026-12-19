import { CircleAlert, LoaderCircle } from "lucide-react";
import { Button } from "../../../components/ui";

export function OlderStatus({
    failed,
    pending,
    onRetry,
}: {
    failed: boolean;
    pending: boolean;
    onRetry: () => void;
}) {
    if (failed) {
        return (
            <div className="flex items-center justify-center gap-2 text-sm">
                <CircleAlert className="flex-none text-danger" size={18} />
                <span role="alert">Couldn’t load older kukis</span>
                <Button
                    variant="ghost"
                    className="text-ink underline underline-offset-3"
                    onClick={onRetry}
                >
                    Try again
                </Button>
            </div>
        );
    }

    if (pending) {
        return (
            <p
                className="flex min-h-11 items-center justify-center gap-2 text-sm text-secondary"
                role="status"
            >
                <LoaderCircle className="motion-safe:animate-spin" size={16} />
                Loading older kukis…
            </p>
        );
    }

    return null;
}
