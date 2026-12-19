import { Tooltip as T } from "radix-ui";
import type { ReactNode } from "react";

export function Tooltip({ children, label }: { children: ReactNode; label: string }) {
    return (
        <T.Provider delayDuration={200}>
            <T.Root>
                <T.Trigger asChild>{children}</T.Trigger>
                <T.Portal>
                    <T.Content
                        sideOffset={6}
                        className="z-50 max-w-xs rounded-button bg-ink p-3 text-sm text-on-ink"
                    >
                        {label}
                    </T.Content>
                </T.Portal>
            </T.Root>
        </T.Provider>
    );
}
