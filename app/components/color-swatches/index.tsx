import { ColorSwatch } from "./color-swatch";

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
                <ColorSwatch
                    key={option}
                    option={option}
                    selected={color === option}
                    onSelect={() => setColor(option)}
                />
            ))}
            {showName && (
                <span className="ml-1 text-sm leading-excerpt text-body capitalize max-desktop:hidden">
                    {color}
                </span>
            )}
        </div>
    );
}
