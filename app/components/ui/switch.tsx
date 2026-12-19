import { cn } from "./cn";
import * as m from "motion/react-m";
import { Switch as S } from "radix-ui";
import type { ComponentProps } from "react";

export function Switch({ className, ...props }: ComponentProps<typeof S.Root>) {
    return (
        <S.Root
            className={cn(
                "h-7 w-12 flex-none rounded-full bg-strong transition-[background-color] duration-160 ease-[ease] aria-checked:bg-ink desktop:mt-0.5 desktop:h-6.5 desktop:w-11",
                className,
            )}
            {...props}
        >
            <S.Thumb asChild>
                <m.span
                    className="ml-[3px] block size-5.5 rounded-full bg-card shadow-[0_1px_2px_rgb(var(--shade)/calc(0.25*var(--shade-k)))] [--switch-travel:20px] desktop:size-5 desktop:[--switch-travel:18px]"
                    initial={false}
                    animate={{ x: props.checked ? "var(--switch-travel)" : "0px" }}
                    transition={{ type: "spring", stiffness: 620, damping: 27 }}
                />
            </S.Thumb>
        </S.Root>
    );
}
