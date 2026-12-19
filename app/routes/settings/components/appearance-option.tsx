import { ThemePreview } from "../../../components/theme-preview";

export function AppearanceOption({
    theme,
    checked,
    disabled,
    onSelect,
}: {
    theme: "light" | "dark" | "system";
    checked: boolean;
    disabled: boolean;
    onSelect: () => void;
}) {
    return (
        <label className="appearance-option group relative flex min-w-0 cursor-pointer flex-col gap-2 rounded-tile border border-line bg-card p-2 has-checked:border-ink has-checked:ring-1 has-checked:ring-ink desktop:gap-2.5 desktop:p-2.5">
            <input
                type="radio"
                className="absolute inset-0 z-1 size-full cursor-pointer opacity-0"
                name="appearance"
                value={theme}
                checked={checked}
                disabled={disabled}
                onChange={onSelect}
            />
            <ThemePreview theme={theme} />
            <span className="appearance-label flex items-center gap-2 text-sm leading-ui font-semibold desktop:text-label">
                <i className="flex size-4.5 flex-none items-center justify-center rounded-full border-2 border-muted group-has-checked:border-ink group-has-checked:after:size-2 group-has-checked:after:rounded-full group-has-checked:after:bg-ink" />
                {theme[0].toUpperCase() + theme.slice(1)}
            </span>
            <span className="-mt-2 pl-6.5 text-caption leading-ui text-muted max-desktop:hidden">
                {
                    {
                        light: "Warm off-white",
                        dark: "Easier at night",
                        system: "Matches your device",
                    }[theme]
                }
            </span>
        </label>
    );
}
