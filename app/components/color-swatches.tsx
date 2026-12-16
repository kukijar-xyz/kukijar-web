import * as m from "motion/react-m";
import type { CSSProperties } from "react";
import { authorColor } from "./ui/colors";

export function ColorSwatches({
  colors,
  color,
  setColor,
  showName = false,
}: {
  colors: string[];
  color: string;
  setColor: (color: string) => void;
  showName?: boolean;
}) {
  return (
    <div className="color-swatches mb-2.5 flex flex-wrap items-center max-desktop:justify-between desktop:gap-2.5">
      {colors.map((option) => (
        <label
          key={option}
          className="color-swatch relative block size-11.5 flex-none cursor-pointer rounded-[50%] border-2 border-transparent p-0.75 transition-[border-color] duration-160 ease-[ease] has-checked:border-ink desktop:size-11"
          style={{ "--swatch": authorColor(option) } as CSSProperties}
        >
          <input
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            type="radio"
            name="color"
            value={option}
            aria-label={option}
            checked={color === option}
            onChange={() => setColor(option)}
          />
          <m.span
            className="block size-full rounded-[50%] bg-(--swatch)"
            initial={false}
            animate={color === option ? "selected" : "idle"}
            variants={{
              selected: { scale: [1, 0.82, 1.09, 1] },
              idle: { scale: 1 },
            }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          />
        </label>
      ))}
      {showName && (
        <span className="ml-1 text-sm leading-excerpt text-body capitalize max-desktop:hidden">
          {color}
        </span>
      )}
    </div>
  );
}
