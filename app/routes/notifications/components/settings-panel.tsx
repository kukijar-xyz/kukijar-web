import type { Schema } from "../../../api/types";
import { Preference, preferenceHelp, preferenceRow, preferences } from "./preference";

type Settings = Schema<"NotificationSettings">;

export function SettingsPanel({
    saved,
    pending,
    onSave,
}: {
    saved?: Settings;
    // The settings that are saving now, if any.
    pending?: Settings;
    onSave: (settings: Settings) => void;
}) {
    return (
        <div
            className="notice-settings flex flex-col gap-1 leading-ui desktop:overflow-hidden desktop:rounded-card desktop:border desktop:border-line desktop:bg-card desktop:p-4.5"
            aria-busy={!!pending}
        >
            <h2 className="mb-1.5 text-section font-bold desktop:mb-2 desktop:text-caption desktop:font-semibold desktop:tracking-eyebrow desktop:text-muted desktop:uppercase">
                Notify me about
            </h2>
            {preferences.map(([name, label, help]) => (
                <Preference
                    key={name}
                    label={label}
                    help={help}
                    checked={!!(pending ?? saved)?.[name]}
                    disabled={!!pending || !saved}
                    onCheckedChange={(checked) => onSave({ ...saved, [name]: checked })}
                />
            ))}
            <div className={preferenceRow}>
                <div className="flex-1">
                    Invites, access and moderation
                    <small className={preferenceHelp}>
                        Slop reasons, folded kukis, probation and invites.
                    </small>
                </div>
                <strong className="text-caption font-semibold text-secondary desktop:mt-0.5">
                    Always on
                </strong>
            </div>
        </div>
    );
}
