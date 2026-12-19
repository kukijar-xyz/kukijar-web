import { clsx } from "clsx";
import { panelMotion } from "./motion";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { AlertDialog as A } from "radix-ui";
import { useState, type ReactNode } from "react";
import { Button } from "./button";

export function Confirm({
    cancel = "Cancel",
    title,
    description,
    trigger,
    children,
}: {
    cancel?: string;
    title: string;
    description: ReactNode;
    trigger: ReactNode;
    children: ReactNode;
}) {
    const [open, setOpen] = useState(false);

    return (
        <A.Root open={open} onOpenChange={setOpen}>
            <A.Trigger asChild>{trigger}</A.Trigger>
            <AnimatePresence>
                {open && (
                    <A.Portal forceMount>
                        <A.Overlay forceMount asChild>
                            <m.div
                                className="fixed inset-0 z-40 bg-(--bg-overlay)"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                            />
                        </A.Overlay>
                        <A.Content forceMount asChild>
                            <m.div
                                className={clsx(
                                    "confirm-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[90dvh] flex-col gap-3 overflow-auto",
                                    "rounded-t-[20px] bg-card px-4 pt-2.5 pb-[max(28px,env(safe-area-inset-bottom))] wrap-anywhere",
                                    "shadow-[0_16px_48px_rgb(var(--shade)/18%)]",
                                    "max-desktop:before:h-1 max-desktop:before:w-9 max-desktop:before:flex-none",
                                    "max-desktop:before:self-center max-desktop:before:rounded-xs max-desktop:before:bg-strong",
                                    "desktop:inset-x-4 desktop:top-1/2 desktop:bottom-auto desktop:max-w-115 desktop:-translate-y-1/2",
                                    "desktop:gap-3.5 desktop:rounded-card desktop:border desktop:border-line desktop:px-6 desktop:py-5.5",
                                )}
                                {...panelMotion}
                            >
                                <A.Title className="mt-1.5 text-section leading-ui font-bold tracking-[-0.01em] desktop:mt-0 desktop:text-xl desktop:leading-ui">
                                    {title}
                                </A.Title>
                                <A.Description className="text-sm leading-[1.55] text-body [&_small]:text-caption [&_small]:leading-normal [&_small]:text-muted [&_:is(span,small)]:mt-3 [&_:is(span,small)]:block desktop:[&_:is(span,small)]:mt-3.5">
                                    {description}
                                </A.Description>
                                <div
                                    className={clsx(
                                        "confirm-actions mt-1 flex flex-col-reverse justify-end gap-3",
                                        "desktop:flex-row desktop:gap-2.5",
                                        "[&_button]:min-h-12 [&_button]:rounded-xl [&_button]:px-4.5 [&_button]:text-label",
                                        "[&_button]:leading-ui",
                                        "max-desktop:[&_button]:w-full",
                                        "desktop:[&_button]:min-h-10 desktop:[&_button]:rounded-input desktop:[&_button]:text-sm",
                                        "desktop:[&_button]:leading-ui",
                                    )}
                                >
                                    <A.Cancel asChild>
                                        <Button className="border-ink text-ink">{cancel}</Button>
                                    </A.Cancel>
                                    {children}
                                </div>
                            </m.div>
                        </A.Content>
                    </A.Portal>
                )}
            </AnimatePresence>
        </A.Root>
    );
}
