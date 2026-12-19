import * as m from "motion/react-m";
import type { CSSProperties } from "react";
import { authorColor } from "@components/ui/colors";

export function ColorSwatch({
    option,
    selected,
    onSelect,
}: {
    option: string;
    selected: boolean;
    onSelect: () => void;
}) {
    return (
        <label
            className="color-swatch relative block size-11.5 flex-none cursor-pointer rounded-[50%] border-2 border-transparent p-0.75 transition-[border-color] duration-160 ease-[ease] has-checked:border-ink desktop:size-11"
            style={{ "--swatch": authorColor(option) } as CSSProperties}
        >
            <input
                className="absolute inset-0 size-full cursor-pointer opacity-0"
                type="radio"
                name="color"
                value={option}
                aria-label={option}
                checked={selected}
                onChange={onSelect}
            />
            <m.span
                className="block size-full rounded-[50%] bg-(--swatch)"
                initial={false}
                animate={selected ? "selected" : "idle"}
                variants={{
                    selected: { scale: [1, 0.82, 1.09, 1] },
                    idle: { scale: 1 },
                }}
                transition={{ duration: 0.28, ease: "easeOut" }}
            />
        </label>
    );
}
