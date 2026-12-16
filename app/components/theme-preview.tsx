export function ThemePreview({
  theme,
}: {
  theme: "light" | "dark" | "system";
}) {
  const miniature = (palette: string) => (
    <span
      className={`theme-miniature absolute inset-0 flex flex-col theme-miniature-${palette}`}
    >
      <span className="box-content flex h-2.5 items-center gap-1.25 border-b border-(--mini-border) bg-(--mini-card) px-2 desktop:h-3.75">
        <i className="size-2 rounded-xs bg-(--mini-ink)" />
        <i className="h-1 w-6.5 rounded-xs bg-(--mini-line)" />
        <i className="ml-auto h-1.75 w-4.5 rounded-[3px] bg-(--mini-ink)" />
      </span>
      <span className="mx-2.5 mt-1.5 box-content flex flex-col gap-1 rounded-md border border-(--mini-border) bg-(--mini-card) px-2 py-1.75 desktop:mt-2.25">
        <span className="flex items-center gap-1">
          <i className="size-2.25 rounded-full bg-(--mini-avatar)" />
          <i className="h-1 w-[34%] rounded-xs bg-(--mini-text)" />
        </span>
        <i className="h-1 w-[88%] rounded-xs bg-(--mini-line)" />
        <i className="h-1 w-[64%] rounded-xs bg-(--mini-line)" />
      </span>
    </span>
  );

  function renderThemePreview() {
    if (theme === "system") {
      return (
        <>
          <span className="absolute inset-0 theme-half-light">
            {miniature("light")}
          </span>
          <span className="absolute inset-0 theme-half-dark">
            {miniature("dark")}
          </span>
        </>
      );
    }

    return miniature(theme);
  }

  return (
    <span
      aria-hidden="true"
      className={`theme-preview relative block box-content h-15 overflow-hidden rounded-lg desktop:h-23 theme-preview-${theme}`}
    >
      {renderThemePreview()}
    </span>
  );
}
