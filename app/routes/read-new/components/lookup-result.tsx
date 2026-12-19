import type { UseQueryResult } from "@tanstack/react-query";
import { Check } from "lucide-react";
import type { Book } from "../../../api/books.server";
import { ErrorToast } from "../../../components/ui/error-toast";

export function LookupResult({ lookup }: { lookup: UseQueryResult<Book> }) {
    if (lookup.error) {
        return (
            <ErrorToast key={lookup.errorUpdatedAt} title="Couldn’t look up the book">
                {lookup.error.message}
            </ErrorToast>
        );
    }

    return (
        lookup.data && (
            <p role="status" className="book-found flex gap-1.5">
                <Check className="mt-0.5 flex-none text-success" size={15} aria-hidden /> Found on
                Open Library. Check the details and fill in any missing fields.
            </p>
        )
    );
}
