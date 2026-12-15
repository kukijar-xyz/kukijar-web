import type { Schema } from "../api/types";
export function BookCover({ book }: { book: Schema<"Read"> }) {
  return book.cover_url ? (
    <img className="read-cover" src={book.cover_url} alt="" />
  ) : (
    <div className="read-cover" aria-hidden="true">
      {book.title
        ?.split(/\s+/)
        .slice(0, 5)
        .map((word) => word[0])
        .join("")
        .toUpperCase()}
    </div>
  );
}
