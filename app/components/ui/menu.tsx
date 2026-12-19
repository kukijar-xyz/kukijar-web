import { panelMotion } from "./motion";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { DropdownMenu as M } from "radix-ui";
import { useState, type ComponentProps, type ReactNode } from "react";
import { cn } from "./cn";

export function Menu({
    trigger,
    children,
    className,
    ...contentProps
}: Pick<
    ComponentProps<typeof M.Content>,
    "align" | "sideOffset" | "collisionPadding" | "onCloseAutoFocus" | "className"
> & {
    trigger: ReactNode;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);

    return (
        <M.Root open={open} onOpenChange={setOpen}>
            <M.Trigger asChild>{trigger}</M.Trigger>
            <AnimatePresence>
                {open && (
                    <M.Portal forceMount>
                        <M.Content forceMount asChild sideOffset={6} {...contentProps}>
                            <m.div
                                {...panelMotion}
                                initial={{ opacity: 0, scale: 0.94, y: -3 }}
                                style={{
                                    transformOrigin:
                                        "var(--radix-dropdown-menu-content-transform-origin)",
                                }}
                                className={cn(
                                    "z-50 min-w-44 rounded-card border border-line bg-card p-2 shadow-lg",
                                    className,
                                )}
                            >
                                {children}
                            </m.div>
                        </M.Content>
                    </M.Portal>
                )}
            </AnimatePresence>
        </M.Root>
    );
}
