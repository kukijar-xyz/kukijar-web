import { useMutation } from "@tanstack/react-query";
import { useRevalidator } from "react-router";
import { client } from "../../../api/client";
import type { Me } from "../../../api/types";
import { ThemePreview } from "../../../components/theme-preview";
import { Card, Heading, Status, Text } from "../../../components/ui";
import { useAppContext } from "../../../context";

export function AppearancePanel({ me }: { me: Me }) {
  const revalidator = useRevalidator();
  const { theme: mode, setTheme } = useAppContext();
  const appearance = useMutation({
    mutationFn: (theme: NonNullable<Me["theme"]>) =>
      client.PATCH("/api/v1/me", { body: { theme } }),
    onMutate: (theme) => {
      const previous = mode;
      setTheme(theme);

      return previous;
    },
    onError: (_error, _theme, previous) => {
      const restored = previous || me.theme || "system";
      setTheme(restored);
    },
    onSuccess: () => revalidator.revalidate(),
  });

  let appearanceStatus = null;
  if (appearance.isPending) {
    appearanceStatus = "Saving appearance…";
  } else if (appearance.isSuccess) {
    appearanceStatus =
      mode === "system"
        ? "Saved. Following your device."
        : `Saved. ${mode === "dark" ? "Dark" : "Light"} on all your devices.`;
  }

  return (
    <Card className="appearance-panel flex flex-col gap-3.5 p-4 desktop:p-6">
      <Heading
        className="text-label leading-ui font-semibold tracking-normal desktop:text-subtitle"
        level={2}
      >
        Appearance
      </Heading>
      <Text className="text-sm leading-copy text-secondary">
        Choose how kukijar looks. It changes right away and is saved to your
        account.
      </Text>
      <div
        role="radiogroup"
        aria-label="Appearance"
        className="grid grid-cols-3 gap-2 desktop:gap-3"
        aria-busy={appearance.isPending}
      >
        {(["light", "dark", "system"] as const).map((theme) => (
          <label
            className="appearance-option group relative flex min-w-0 cursor-pointer flex-col gap-2 rounded-tile border border-line bg-card p-2 has-checked:border-ink has-checked:ring-1 has-checked:ring-ink desktop:gap-2.5 desktop:p-2.5"
            key={theme}
          >
            <input
              type="radio"
              className="absolute inset-0 z-1 size-full cursor-pointer opacity-0"
              name="appearance"
              value={theme}
              checked={mode === theme}
              disabled={appearance.isPending}
              onChange={() => appearance.mutate(theme)}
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
        ))}
      </div>

      <Text className="text-caption leading-copy text-muted">
        {mode === "system"
          ? "System follows your phone or computer and switches with it, for example dark after sunset."
          : "Applies on every device where you’re signed in. Pick System to follow each device instead."}
      </Text>
      <div className="appearance-status min-h-4.5 text-caption leading-ui text-success">
        {" "}
        <Status
          error={appearance.isError}
          errorTitle="Couldn’t save your appearance"
        >
          {appearance.error?.message || appearanceStatus}
        </Status>
      </div>
    </Card>
  );
}
