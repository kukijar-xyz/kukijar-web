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
            {items.map((item) => (
                <TabLink
                    key={item.value}
                    to={item.to}
                    aria-current={item.value === value ? "page" : undefined}
                    className={cn(
                        "flex shrink-0 items-center border-b-3 px-1 text-sm font-semibold",
                        item.value === value
                            ? "border-ink text-ink"
                            : "border-transparent text-secondary",
                    )}
                >
                    {item.label}
                </TabLink>
            ))}
        </nav>
    );
}
