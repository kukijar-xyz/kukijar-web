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
    <div className="color-swatches">
      {colors.map((option) => (
        <label
          key={option}
          className="color-swatch"
          style={{ "--swatch": authorColor(option) } as CSSProperties}
        >
          <input
            type="radio"
            name="color"
            value={option}
            aria-label={option}
            checked={color === option}
            onChange={() => setColor(option)}
          />
          <m.span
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
      {showName && <span className="color-name">{color}</span>}
    </div>
  );
}
