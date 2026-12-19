import { ErrorToast } from "./error-toast";
import { Label } from "radix-ui";
import type { ReactNode } from "react";

export function Field({
    label,
    help,
    error,
    children,
    id,
}: {
    label: ReactNode;
    help?: ReactNode;
    error?: string;
    children: ReactNode;
    id: string;
}) {
    return (
        <div className="flex flex-col gap-1.5">
            <Label.Root htmlFor={id} className="text-sm font-semibold">
                {label}
            </Label.Root>
            {children}
            {help && (
                <p id={id + "-help"} className="text-sm text-muted">
                    {help}
                </p>
            )}
            {error && <ErrorToast>{error}</ErrorToast>}
        </div>
    );
}
