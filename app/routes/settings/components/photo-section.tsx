import { useMutation } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { useRevalidator } from "react-router";
import { client } from "../../../api/client";
import type { Me } from "../../../api/types";
import { ApiButton } from "../../../components/api-form";
import { Avatar, Row, ErrorToast, Text } from "../../../components/ui";
import { uploadAvatar } from "../api/upload-avatar";
import { PhotoHelp } from "./photo-help";

export function PhotoSection({ me, preview }: { me: Me; preview: Me }) {
    const revalidator = useRevalidator();

    const photo = useMutation({
        mutationFn: uploadAvatar,
        onSuccess: () => revalidator.revalidate(),
    });

    let photoLabel = "Upload photo";

    if (photo.isPending) {
        photoLabel = "Uploading…";
    } else if (me.photo_url) {
        photoLabel = "Change photo";
    }

    return (
        <section
            className="flex flex-wrap items-center gap-3 max-desktop:flex-col desktop:gap-6 desktop:border-b desktop:border-line-soft desktop:p-6"
            aria-labelledby="photo-heading"
        >
            <div className="profile-photo-avatar">
                <Avatar person={preview} size="profile" initialsColor="var(--color-white)" />
            </div>
            <div className="profile-photo-controls flex flex-none flex-col gap-3 max-desktop:items-center desktop:grow desktop:shrink desktop:basis-65 desktop:gap-2.5">
                <h2
                    className="text-label leading-ui font-semibold max-desktop:hidden"
                    id="photo-heading"
                >
                    Profile picture
                </h2>
                <Row>
                    <label className="photo-upload relative inline-flex h-11.5 cursor-pointer items-center gap-2 rounded-xl border border-ink bg-card px-4 text-label font-semibold text-action desktop:h-10 desktop:rounded-input desktop:text-sm desktop:leading-excerpt">
                        <Upload size={16} aria-hidden="true" />
                        {photoLabel}
                        <input
                            type="file"
                            className="absolute inset-0 size-full cursor-pointer opacity-0"
                            aria-label="Upload photo"
                            aria-describedby="photo-help"
                            accept="image/jpeg,image/png,image/webp"
                            disabled={photo.isPending}
                            onChange={(event) => {
                                const file = event.currentTarget.files?.[0];

                                if (file) {
                                    photo.mutate(file);
                                }

                                event.currentTarget.value = "";
                            }}
                        />
                    </label>
                    {me.photo_url && (
                        <ApiButton
                            variant="ghost"
                            action={() => client.DELETE("/api/v1/me/avatar")}
                            pending="Removing…"
                        >
                            Remove photo
                        </ApiButton>
                    )}
                </Row>
                {photo.error && (
                    <ErrorToast key={photo.submittedAt} title="Couldn’t upload your photo">
                        {photo.error.message}
                    </ErrorToast>
                )}
                <Text id="photo-help">
                    <PhotoHelp hasPhoto={!!me.photo_url} />
                </Text>
            </div>
        </section>
    );
}
