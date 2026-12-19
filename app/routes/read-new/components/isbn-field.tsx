import type { UseQueryResult } from "@tanstack/react-query";
import type { Book } from "../../../api/books.server";
import { Button, Input } from "../../../components/ui";
import { LookupResult } from "./lookup-result";

export function IsbnField({
    isbn,
    number,
    lookup,
    onChange,
    onFind,
}: {
    isbn: string;
    // The ISBN without spaces and dashes.
    number: string;
    lookup: UseQueryResult<Book>;
    onChange: (isbn: string) => void;
    onFind: () => void;
}) {
    return (
        <div>
            <label htmlFor="isbn">ISBN</label>
            <div className="mt-1.5 flex items-center gap-2">
                <Input
                    className="min-w-0"
                    id="isbn"
                    name="isbn"
                    value={isbn}
                    readOnly={lookup.isFetching}
                    onChange={(event) => onChange(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") {
                            event.preventDefault();

                            if (number) {
                                void onFind();
                            }
                        }
                    }}
                />
                <Button
                    type="button"
                    className="min-h-12 flex-none border-ink text-ink desktop:min-h-11"
                    disabled={!number || lookup.isFetching}
                    onClick={onFind}
                >
                    {lookup.isFetching ? "Looking up…" : "Look up"}
                </Button>
            </div>
            <LookupResult lookup={lookup} />
        </div>
    );
}
