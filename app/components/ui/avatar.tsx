import { authorColor, contrastInk } from "./colors";
import { cn } from "./cn";

export function Avatar({
  person,
  size = "default",
  tint = false,
}: {
  person?: {
    name?: string;
    handle?: string;
    color?: string;
    photo_url?: string | null;
  };
  size?: "small" | "default" | "profile" | "tile";
  tint?: boolean;
}) {
  const words = (person?.name || person?.handle || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2);
  const initials =
    words.length === 1
      ? Array.from(words[0]).slice(0, 2).join("")
      : words.map((x) => Array.from(x)[0]).join("");
  const color = authorColor(person?.color);
  return (
    <span
      style={
        tint
          ? ({
              "--avatar-color": color,
              "--avatar-ink": contrastInk(color!),
            } as React.CSSProperties)
          : { backgroundColor: color, color: contrastInk(color!) }
      }
      data-color={color?.toLowerCase()}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden font-bold",
        tint && "avatar-tint",
        size === "tile"
          ? "avatar-tile"
          : size === "profile"
            ? "size-18 rounded-2xl text-2xl desktop:size-22"
            : size === "small"
              ? "size-7 rounded-full text-xs"
              : "avatar-post",
      )}
    >
      {person?.photo_url ? (
        <img src={person.photo_url} alt="" className="size-full object-cover" />
      ) : (
        initials.toUpperCase()
      )}
    </span>
  );
}
