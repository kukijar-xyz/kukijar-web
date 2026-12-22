import { initialsFor } from "./initials";
import { authorColor, contrastInk } from "./colors";
import { cn } from "./cn";

const sizes = {
    tile: "size-7.5 rounded-lg text-[11px]",
    profile: "size-18 rounded-2xl text-2xl desktop:size-22",
    host: "size-5 rounded-full text-[9px] leading-3",
    small: "size-7 rounded-full text-xs",
    comment: "size-9 rounded-full text-[13px]",
    reply: "size-7 rounded-full text-[10px]",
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
    const color = authorColor(person?.color);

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
            {person?.photo_url ? (
                <img
                    loading="lazy"
                    src={person.photo_url}
                    alt=""
                    className="size-full object-cover"
                />
            ) : (
                initialsFor(person?.name || person?.handle || "?")
            )}
        </span>
    );
}
