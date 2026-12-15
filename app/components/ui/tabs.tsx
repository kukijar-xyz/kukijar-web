import { TabLink } from "./tab-link";
import { cn } from "./cn";

export function Tabs({
  items,
  value,
}: {
  items: { label: string; to: string; value: string }[];
  value: string;
}) {
  return (
    <nav
      aria-label="Page sections"
      className="flex min-h-13 gap-5 overflow-x-auto border-b border-line"
    >
      {items.map((x) => (
        <TabLink
          key={x.value}
          to={x.to}
          aria-current={x.value === value ? "page" : undefined}
          className={cn(
            "flex shrink-0 items-center border-b-2 px-1 text-sm font-semibold",
            x.value === value
              ? "border-transparent text-ink"
              : "border-transparent text-secondary",
          )}
        >
          {x.label}
        </TabLink>
      ))}
    </nav>
  );
}
