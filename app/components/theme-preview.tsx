import { ThemeMiniature } from "./theme-miniature";

export function ThemePreview({ theme }: { theme: "light" | "dark" | "system" }) {
    return (
        <span
            aria-hidden="true"
            className={`theme-preview relative block box-content h-15 overflow-hidden rounded-lg desktop:h-23 theme-preview-${theme}`}
        >
            {theme === "system" ? (
                <>
                    <span className="absolute inset-0 theme-half-light">
                        <ThemeMiniature palette="light" />
                    </span>
                    <span className="absolute inset-0 theme-half-dark">
                        <ThemeMiniature palette="dark" />
                    </span>
                </>
            ) : (
                <ThemeMiniature palette={theme} />
            )}
        </span>
    );
}
