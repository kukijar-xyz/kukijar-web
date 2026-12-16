import { authorColor, contrastInk } from "./colors";
import { cn } from "./cn";

const sizes = {
  tile: "size-7.5 rounded-lg text-[11px]",
  profile: "size-18 rounded-2xl text-2xl desktop:size-22",
  host: "size-5 rounded-full text-[9px] leading-3",
  small: "size-7 rounded-full text-xs",
  default: "avatar-post",
};

export function Avatar({
  person,
  size = "default",
  tint = false,
  initialsColor,
}: {
  person?: {
    name?: string;
    handle?: string;
    color?: string;
    photo_url?: string | null;
  };
  size?: keyof typeof sizes;
  tint?: boolean;
  initialsColor?: string;
}) {
  const words = (person?.name || person?.handle || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2);

  let initials: string;
  if (words.length === 1) {
    initials = Array.from(words[0]).slice(0, 2).join("");
  } else {
    initials = words.map((x) => Array.from(x)[0]).join("");
  }

  const color = authorColor(person?.color);

  function renderContent() {
    if (person?.photo_url) {
      return (
        <img
          loading="lazy"
          src={person.photo_url}
          alt=""
          className="size-full object-cover"
        />
      );
    }

    return initials.toUpperCase();
  }

  return (
    <span
      style={
        tint
          ? ({
              "--avatar-color": color,
              "--avatar-ink": contrastInk(color!),
            } as React.CSSProperties)
          : {
              backgroundColor: color,
              color: initialsColor ?? contrastInk(color!),
            }
      }
      data-color={color?.toLowerCase()}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden font-bold",
        tint && "avatar-tint",
        sizes[size],
      )}
    >
      {renderContent()}
    </span>
  );
}
