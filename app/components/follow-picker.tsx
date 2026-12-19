import { capture } from "../analytics";
import { authorProperties } from "../api/event-context";
import { ChevronDown } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { client } from "../api/client";
import type { Schema } from "../api/types";
import { ApiForm } from "./api-form";
import { Button } from "./ui";

const scopeOption =
    "mb-3 flex min-h-11 cursor-pointer items-start gap-3.5 rounded-xl border border-line px-4.25 py-2.75 font-semibold has-checked:border-ink has-checked:bg-page desktop:mb-2.5 desktop:min-h-9.5 desktop:gap-3 desktop:px-4 desktop:py-2.5";

export function FollowPicker({ profile }: { profile: Schema<"Profile"> }) {
    const [open, setOpen] = useState(false);
    const [all, setAll] = useState(!!profile.follow?.all);
    const tracks = profile.tracks ?? [];
    const selected = tracks.filter((track) => profile.follow?.tracks?.includes(track.id!));

    let label;

    if (profile.follow?.all) {
        label = "Following all tracks";
    } else if (selected.length) {
        label = "Following " + selected.length + " of " + tracks.length + " tracks";
    } else {
        label = "Follow";
    }

    return (
        <Popover.Root
            modal
            open={open}
            onOpenChange={(next) => {
                setAll(!!profile.follow?.all);
                setOpen(next);
            }}
        >
            <Popover.Trigger asChild>
                <Button variant="primary">
                    {label}
                    <ChevronDown size={14} />
                </Button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content
                    align="end"
                    sideOffset={8}
                    collisionPadding={12}
                    className="follow-picker"
                    aria-label={"Follow " + profile.name}
                >
                    <h2 className="mb-3 font-sans text-section leading-ui font-bold desktop:text-subtitle">
                        Follow {profile.name}
                    </h2>
                    <ApiForm
                        submit={(form) =>
                            client.PUT("/api/v1/users/{handle}/follows", {
                                params: { path: { handle: profile.handle! } },
                                body: all
                                    ? { all: true }
                                    : { tracks: form.getAll("tracks").map(String) },
                            })
                        }
                        onSuccess={({ data }) => {
                            const count = data?.tracks?.length || 0;
                            let mode = "none";

                            if (data?.all) {
                                mode = "all";
                            } else if (count) {
                                mode = "selected";
                            }

                            const properties = {
                                ...authorProperties(profile),
                                mode,
                                track_count: count,
                            };

                            if (!profile.follow?.all && !selected.length && mode !== "none") {
                                capture("follow_created", properties);
                            } else {
                                capture("follow_changed", properties);
                            }

                            setOpen(false);
                        }}
                    >
                        <label className={scopeOption}>
                            <input
                                type="radio"
                                className="mt-0.75"
                                name="scope"
                                checked={all}
                                onChange={() => setAll(true)}
                            />
                            <span className="wrap-anywhere">
                                All tracks<small>Including tracks they start later</small>
                            </span>
                        </label>
                        <label className={scopeOption}>
                            <input
                                type="radio"
                                className="mt-0.75"
                                name="scope"
                                checked={!all}
                                onChange={() => setAll(false)}
                            />
                            <span className="wrap-anywhere">
                                Only selected tracks
                                <small>We’ll ask before adding new ones</small>
                            </span>
                        </label>
                        <div hidden={all}>
                            {tracks.map((track) => (
                                <label
                                    key={track.id}
                                    className="flex min-h-11 cursor-pointer items-center gap-3 px-3 desktop:min-h-9.5 desktop:px-4"
                                >
                                    <input
                                        type="checkbox"
                                        name="tracks"
                                        value={track.id}
                                        defaultChecked={
                                            !!profile.follow?.all || selected.includes(track)
                                        }
                                    />
                                    <span className="wrap-anywhere before:mr-2.5 before:inline-block before:size-2.5 before:rounded-[3px] before:bg-line-strong before:align-middle">
                                        {track.title}
                                    </span>
                                    <small className="ml-auto capitalize max-desktop:hidden">
                                        {track.status}
                                    </small>
                                </label>
                            ))}
                        </div>
                        <Button
                            type="submit"
                            variant="primary"
                            className="mt-3 min-h-12 w-full max-desktop:rounded-xl max-desktop:bg-content max-desktop:text-label max-desktop:text-card desktop:min-h-10"
                        >
                            Save
                        </Button>
                    </ApiForm>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}
