export const authorColors: Record<string, string> = {
  violet: "#6d5bd0",
  teal: "#0e8a7e",
  orange: "#e0662d",
  blue: "#2f64c9",
  pink: "#c2417a",
  green: "#3f7d20",
};
export function authorColor(value = "violet") {
  return (
    authorColors[value] ||
    (/^#[\da-f]{6}$/i.test(value) ? value : authorColors.violet)
  );
}
