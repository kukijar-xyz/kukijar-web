import { useMutation } from "@tanstack/react-query";
import { useRevalidator } from "react-router";
import { client } from "../../../api/client";
import type { Me } from "../../../api/types";
import { Card, Heading, ErrorToast, Text } from "../../../components/ui";
import { useAppContext } from "../../../context";
import { AppearanceOption } from "./appearance-option";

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

    return (
        <Card className="appearance-panel flex flex-col gap-3.5 p-4 desktop:p-6">
            <Heading
                className="text-label leading-ui font-semibold tracking-normal desktop:text-subtitle"
                level={2}
            >
                Appearance
            </Heading>
            <Text className="text-sm leading-copy text-secondary">
                Choose how kukijar looks. It changes right away and is saved to your account.
            </Text>
            <div
                role="radiogroup"
                aria-label="Appearance"
                className="grid grid-cols-3 gap-2 desktop:gap-3"
                aria-busy={appearance.isPending}
            >
                {(["light", "dark", "system"] as const).map((theme) => (
                    <AppearanceOption
                        key={theme}
                        theme={theme}
                        checked={mode === theme}
                        disabled={appearance.isPending}
                        onSelect={() => appearance.mutate(theme)}
                    />
                ))}
            </div>

            <Text className="text-caption leading-copy text-muted">
                {mode === "system"
                    ? "System follows your phone or computer and switches with it, for example dark after sunset."
                    : "Applies on every device where you’re signed in. Pick System to follow each device instead."}
            </Text>
            <div className="appearance-status min-h-4.5 text-caption leading-ui text-success">
                {" "}
                {appearance.error && (
                    <ErrorToast key={appearance.submittedAt} title="Couldn’t save your appearance">
                        {appearance.error.message}
                    </ErrorToast>
                )}
            </div>
        </Card>
    );
}
