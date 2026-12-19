import * as m from "motion/react-m";
import { DropdownMenu } from "radix-ui";
import { Fragment } from "react";
import type { reactions } from "./reactions";

export function ReactionOption({
    kind,
    index,
    mine,
    reduced,
    onSelect,
}: {
    kind: (typeof reactions)[number];
    // The place in the tray, for the stagger and the tilt.
    index: number;
    // True when this is the reader's reaction now.
    mine: boolean;
    reduced: boolean;
    onSelect: () => void;
}) {
    return (
        <Fragment>
            {kind.id === "slop" && (
                <DropdownMenu.Separator className="mx-1 h-7 w-px flex-none bg-line-soft desktop:mb-1.5 desktop:h-11" />
            )}
            <DropdownMenu.Item
                asChild
                aria-label={kind.label}
                data-kind={kind.id}
                data-selected={mine}
                onSelect={onSelect}
            >
                <m.div
                    className="flex w-11.5 min-w-0 cursor-pointer flex-col items-center gap-1 rounded-tile px-0 max-desktop:h-11 max-desktop:justify-center desktop:pt-1.5 desktop:pb-1 font-sans text-display leading-none font-normal data-highlighted:bg-soft data-highlighted:outline-none desktop:w-16"
                    whileHover={reduced ? undefined : "lift"}
                    whileFocus={reduced ? undefined : "lift"}
                    whileTap={reduced ? undefined : "press"}
                >
                    <m.span
                        aria-hidden="true"
                        initial={reduced ? false : { opacity: 0, scale: 0.65, y: 5 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{
                            type: "spring",
                            stiffness: 480,
                            damping: 20,
                            delay: index * 0.022,
                        }}
                    >
                        <m.span
                            className="reaction-emoji"
                            variants={{
                                lift: {
                                    scale: 1.32,
                                    y: -5,
                                    rotate: index % 2 ? 9 : -9,
                                },
                                press: { scale: 0.86 },
                            }}
                            transition={{
                                type: "spring",
                                stiffness: 520,
                                damping: 18,
                            }}
                        >
                            {kind.emoji}
                        </m.span>
                    </m.span>
                    <small className="hidden font-sans text-[11px] leading-ui font-semibold whitespace-nowrap text-secondary desktop:block">
                        {kind.label}
                    </small>
                </m.div>
            </DropdownMenu.Item>
        </Fragment>
    );
}
