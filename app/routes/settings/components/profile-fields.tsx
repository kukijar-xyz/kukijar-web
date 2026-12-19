import { Lock } from "lucide-react";
import type { Me } from "../../../api/types";
import { ColorSwatches } from "../../../components/color-swatches";
import { Avatar, Field, Input, Text, Textarea } from "../../../components/ui";

export function ProfileFields({
    me,
    colors,
    preview,
    name,
    setName,
    bio,
    setBio,
    color,
    setColor,
}: {
    me: Me;
    colors: string[];
    preview: Me;
    name: string;
    setName: (name: string) => void;
    bio: string;
    setBio: (bio: string) => void;
    color: string;
    setColor: (color: string) => void;
}) {
    return (
        <div className="profile-fields flex flex-col gap-5 p-4 max-desktop:rounded-card max-desktop:border max-desktop:border-line max-desktop:bg-card desktop:gap-6 desktop:p-6">
            <Field
                id="name"
                label="Display name"
                help={
                    <>
                        Up to 50 characters.
                        <span className="max-desktop:hidden"> Shown above your kukis.</span>
                    </>
                }
            >
                <Input
                    id="name"
                    aria-describedby="name-help"
                    name="display_name"
                    autoComplete="name"
                    required
                    maxLength={50}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                />
            </Field>
            <Field
                id="bio"
                label={
                    <>
                        Bio <span className="font-normal text-muted">(optional)</span>
                    </>
                }
                help="Up to 160 characters. What you’re learning, or where you’re coming from."
            >
                <Textarea
                    id="bio"
                    aria-describedby="bio-help"
                    name="bio"
                    rows={3}
                    maxLength={160}
                    value={bio}
                    onChange={(event) => setBio(event.target.value)}
                />
            </Field>
            <Field
                id="handle"
                label="Username"
                help={
                    <>
                        <span className="max-desktop:hidden">
                            Your profile link is kukijar/@{me.handle}.{" "}
                        </span>
                        Usernames can’t be changed yet.
                    </>
                }
            >
                <div className="profile-username flex h-12 items-center gap-2 rounded-xl border border-line bg-page px-3.5 text-muted">
                    <span aria-hidden="true">@</span>
                    <Input id="handle" aria-describedby="handle-help" value={me.handle} readOnly />
                    <Lock size={16} aria-hidden="true" />
                </div>
            </Field>
            <fieldset className="min-w-0">
                <legend className="mb-2.5 text-label leading-ui font-semibold">
                    Your color{" "}
                    <span className="font-normal text-muted capitalize desktop:hidden">
                        · {color}
                    </span>
                </legend>
                <ColorSwatches colors={colors} color={color} setColor={setColor} showName />
                <Text>
                    {me.photo_url
                        ? "Used for your share cards and the dot next to your tracks. Your photo replaces the initials."
                        : "Used for your initials avatar, your share cards and the dot next to your tracks."}
                </Text>
            </fieldset>
            <div className="profile-preview hidden flex-col gap-2.5! desktop:flex">
                <Text className="font-semibold tracking-eyebrow uppercase">Preview</Text>
                <div className="flex flex-wrap items-center gap-2.5 rounded-card border border-line px-4.5 py-3.5">
                    <Avatar person={preview} initialsColor="var(--color-white)" />
                    <strong className="text-label font-semibold">
                        {name.trim() || "Your name"}
                    </strong>
                    <span className="text-sm leading-excerpt text-muted">@{me.handle} · 2h</span>
                </div>
            </div>
        </div>
    );
}
