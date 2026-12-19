export const authorColors: Record<string, string> = {
    violet: "#6d5bd0",
    teal: "#0e8a7e",
    orange: "#e0662d",
    blue: "#2f64c9",
    pink: "#c2417a",
    green: "#3f7d20",
};

export function authorColor(value = "violet") {
    return authorColors[value] || (/^#[\da-f]{6}$/i.test(value) ? value : authorColors.violet);
}

export function contrastInk(hex: string) {
    const rgb = [1, 3, 5]
        .map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
        .map((channel) => {
            if (channel <= 0.04045) {
                return channel / 12.92;
            }

            return ((channel + 0.055) / 1.055) ** 2.4;
        });

    const luminance = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;

    if ((luminance + 0.05) / 0.05 > 1.05 / (luminance + 0.05)) {
        return "#000000";
    }

    return "#ffffff";
}
