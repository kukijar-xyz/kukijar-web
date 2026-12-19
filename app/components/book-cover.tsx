import type { Schema } from "../api/types";

const coverClass =
    "read-cover row-start-1 flex h-14 w-10.5 items-end overflow-hidden rounded-[4px_7px_7px_4px] border border-line bg-soft object-cover text-[10px] leading-ui font-bold text-secondary shadow-[inset_3px_0_var(--border-strong)] desktop:row-span-2 desktop:row-start-1 desktop:h-17.5 desktop:w-13 desktop:shadow-[inset_4px_0_var(--border-strong)]";

export function BookCover({ book }: { book: Pick<Schema<"Read">, "title" | "cover_url"> }) {
    if (book.cover_url) {
        return <img loading="lazy" className={coverClass} src={book.cover_url} alt={book.title} />;
    }

    return (
        <div className={coverClass + " pb-2.5 pl-3"} aria-hidden="true">
            {book.title
                ?.split(/\s+/)
                .slice(0, 5)
                .map((word) => word[0])
                .join("")
                .toUpperCase()}
        </div>
    );
}
