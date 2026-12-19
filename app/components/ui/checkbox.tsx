import { useId, type ComponentProps } from "react";

export function Checkbox({ label, ...props }: ComponentProps<"input"> & { label: string }) {
    const id = useId();

    return (
        <label htmlFor={id} className="flex min-h-11 items-center gap-3 text-sm">
            <input {...props} id={id} type="checkbox" className="size-5 accent-ink" />
            {label}
        </label>
    );
}
