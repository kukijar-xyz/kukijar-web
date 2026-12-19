import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import type { ReactNode } from "react";
import { ErrorToast } from "./error-toast";

export function Status({
    children,
    errorTitle,
    error,
}: {
    children?: ReactNode;
    error?: boolean;
    errorTitle?: string;
}) {
    if (error && children) {
        return (
            <ErrorToast title={errorTitle} key={String(children)}>
                {children}
            </ErrorToast>
        );
    }

    return (
        <AnimatePresence initial={false}>
            {children && (
                <m.p
                    role="status"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="text-sm text-success"
                >
                    {children}
                </m.p>
            )}
        </AnimatePresence>
    );
}
