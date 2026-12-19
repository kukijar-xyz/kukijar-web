import { DropdownMenu as M } from "radix-ui";
import type { ReactNode } from "react";

export function MenuItem({ children, onSelect }: { children: ReactNode; onSelect?: () => void }) {
    return (
        <M.Item
            onSelect={onSelect}
            className="flex min-h-11 cursor-pointer items-center rounded-button px-3 text-sm outline-none focus:bg-soft"
        >
            {children}
        </M.Item>
    );
}
