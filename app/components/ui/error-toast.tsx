import { CircleAlert, X } from "lucide-react";
import * as m from "motion/react-m";
import { Toast } from "radix-ui";
import { useRef, type ReactNode } from "react";

export function ErrorToast({
    title,
    onDismiss,
    children,
}: {
    title?: string;
    onDismiss?: () => void;
    children?: ReactNode;
}) {
    const returnFocus = useRef<HTMLElement | null>(null);

    if (!title && !children) {
        return null;
    }

    return (
        <Toast.Root
            asChild
            onOpenChange={(open) => {
                if (!open) {
                    onDismiss?.();
                }
            }}
        >
            <m.li
                className="error-toast pointer-events-auto flex items-start gap-3 rounded-[14px] border border-line bg-card p-4 pr-2 text-label leading-help font-semibold text-content shadow-[0_12px_32px_rgb(22_22_26/14%)] desktop:py-3.5 desktop:pr-2.5 desktop:text-sm desktop:leading-help dark:shadow-[0_12px_32px_rgb(0_0_0/56%)]"
                onFocusCapture={(event) => {
                    const from = event.relatedTarget;

                    if (from instanceof HTMLElement && !event.currentTarget.contains(from)) {
                        returnFocus.current = from;
                    }
                }}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
            >
                <CircleAlert className="mt-px flex-none text-danger" size={20} aria-hidden />
                <div className="min-w-0 flex-1 wrap-anywhere">
                    <Toast.Title>{title || children}</Toast.Title>
                    {title && children && (
                        <Toast.Description className="mt-0.5 text-sm leading-copy font-normal text-body desktop:text-caption">
                            {children}
                        </Toast.Description>
                    )}
                </div>
                <Toast.Close
                    className="-mt-1.5 grid size-11 flex-none place-items-center rounded-input text-muted hover:bg-soft desktop:size-9"
                    aria-label="Dismiss error"
                    onClick={(event) => {
                        // Leave the viewport before it unmounts so Radix resumes the next toast’s timer.
                        if (returnFocus.current?.isConnected) {
                            returnFocus.current.focus({ preventScroll: true });
                        } else {
                            event.currentTarget.blur();
                        }
                    }}
                >
                    <X size={18} aria-hidden />
                </Toast.Close>
            </m.li>
        </Toast.Root>
    );
}
