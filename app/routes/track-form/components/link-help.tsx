import type { UseQueryResult } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { ErrorToast } from "../../../components/ui/error-toast";

export function LinkHelp({
    editing,
    slug,
    checked,
    valid,
    checking,
    unavailable,
    check,
}: {
    // True when the track exists. Its link can't change.
    editing: boolean;
    slug: string;
    // The link that the last check asked about.
    checked: string;
    valid: boolean;
    checking: boolean;
    unavailable: boolean;
    check: UseQueryResult<{ available?: boolean; message?: string } | undefined>;
}) {
    if (editing) {
        return "The link stays the same when you rename, so shared links and RSS keep working.";
    }

    if (!slug) {
        return "Leave empty to use the track name.";
    }

    if (!valid && checked !== slug) {
        return null;
    }

    if (!valid) {
        return <ErrorToast>Use lowercase letters, numbers and single dashes.</ErrorToast>;
    }

    if (checking) {
        return "Checking…";
    }

    if (check.error) {
        return <ErrorToast>{check.error.message}</ErrorToast>;
    }

    if (unavailable) {
        return <ErrorToast>{check.data?.message || "This link is already taken."}</ErrorToast>;
    }

    if (check.data?.available) {
        return (
            <>
                <Check size={14} /> Available.{" "}
                <span className="desktop:hidden">Fixed once created.</span>
                <span className="hidden desktop:inline">
                    Made from the title. It can’t change after you create the track, so old links
                    keep working.
                </span>
            </>
        );
    }

    return null;
}
