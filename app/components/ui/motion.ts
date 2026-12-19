export const panelMotion = {
    initial: { opacity: 0, scale: 0.96, y: 12 },
    animate: {
        opacity: 1,
        scale: 1,
        y: 0,
        transition: {
            type: "spring",
            stiffness: 480,
            damping: 30,
            opacity: { duration: 0.14 },
        },
    },
    exit: { opacity: 0, scale: 0.98, y: 6, transition: { duration: 0.12 } },
} as const;
