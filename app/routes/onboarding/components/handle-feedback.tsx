import type { UseQueryResult } from "@tanstack/react-query";
import { ErrorToast } from "../../../components/ui/error-toast";

export function HandleFeedback({
    handle,
    checked,
    valid,
    checking,
    unavailable,
    check,
}: {
    handle: string;
    // The handle that the last check asked about.
    checked: string;
    valid: boolean;
    checking: boolean;
    unavailable: boolean;
    check: UseQueryResult<{ available?: boolean; message?: string }>;
}) {
    if (!handle || (!valid && checked !== handle)) {
        return null;
    }

    if (!valid) {
        return <ErrorToast>Use 3–20 letters, numbers or underscores.</ErrorToast>;
    }

    if (checking) {
        return "Checking…";
    }

    if (check.isError) {
        return (
            <>
                <ErrorToast key={check.errorUpdatedAt}>{check.error.message}</ErrorToast>
                <button
                    className="px-3 py-2 font-semibold text-content underline"
                    type="button"
                    onClick={() => void check.refetch()}
                >
                    Retry
                </button>
            </>
        );
    }

    if (unavailable) {
        return <ErrorToast>{check.data?.message || "That handle is taken."}</ErrorToast>;
    }

    if (check.data?.available) {
        return "✓ @" + handle + " is available";
    }

    return null;
}
