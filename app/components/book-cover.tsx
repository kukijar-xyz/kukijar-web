import type { Schema } from "../api/types";

export function BookCover({ book }: { book: Schema<"Read"> }) {
  if (book.cover_url) {
    return (
      <img
        loading="lazy"
        className="read-cover"
        src={book.cover_url}
        alt={book.title}
      />
    );
  }

  return (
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
