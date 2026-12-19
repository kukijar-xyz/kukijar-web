import { panelMotion } from "./motion";
import { X } from "lucide-react";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { Dialog as D } from "radix-ui";
import { useState, type ReactNode } from "react";
import { Button } from "./button";
import { cn } from "./cn";
import { Row } from "./row";

const overlay = "fixed inset-0 z-40 bg-(--bg-sheet-overlay)";

const dialog =
    "fixed inset-x-4 top-1/2 z-50 mx-auto max-h-[85dvh] max-w-lg -translate-y-1/2 overflow-auto rounded-card border border-line bg-card p-6 shadow-xl";

export function Dialog({
    className,
    title,
    description,
    trigger,
    children,
    sheet = false,
    open: controlledOpen,
    onOpenChange,
}: {
    className?: string;
    title: string;
    description?: ReactNode;
    trigger?: ReactNode;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    children: ReactNode;
    sheet?: boolean;
}) {
    const [localOpen, setLocalOpen] = useState(false);
    const open = controlledOpen ?? localOpen;
    const setOpen = onOpenChange ?? setLocalOpen;

    return (
        <D.Root open={open} onOpenChange={setOpen}>
            {trigger && <D.Trigger asChild>{trigger}</D.Trigger>}
            <AnimatePresence>
                {open && (
                    <D.Portal forceMount>
                        <D.Overlay forceMount asChild>
                            <m.div
                                className={overlay}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                            />
                        </D.Overlay>
                        <D.Content forceMount asChild>
                            <m.div
                                {...panelMotion}
                                initial={sheet ? { opacity: 0, y: 32 } : panelMotion.initial}
                                className={cn(
                                    dialog,
                                    sheet &&
                                        "max-desktop:inset-x-0 max-desktop:top-auto max-desktop:bottom-0 max-desktop:translate-y-0 max-desktop:rounded-b-none",
                                    className,
                                )}
                            >
                                <Row className="mb-4 justify-between">
                                    <D.Title className="text-xl font-bold">{title}</D.Title>
                                    <D.Close asChild>
                                        <Button size="icon" variant="ghost" aria-label="Close">
                                            <X size={20} />
                                        </Button>
                                    </D.Close>
                                </Row>
                                <D.Description
                                    className={description ? "mb-4 text-sm text-muted" : "sr-only"}
                                >
                                    {description || title}
                                </D.Description>
                                {children}
                            </m.div>
                        </D.Content>
                    </D.Portal>
                )}
            </AnimatePresence>
        </D.Root>
    );
}
