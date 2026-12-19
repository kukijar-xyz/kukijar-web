import { client } from "../../../api/client";
import { uploadImage } from "../../../api/upload";

export async function uploadAvatar(file: File) {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error("That file type isn’t supported. Use a JPEG, PNG or WebP image.");
    }

    if (file.size > 5 * 1024 * 1024) {
        throw new Error("That image is over 5 MB. Try a smaller one.");
    }

    const { path } = await uploadImage(file, "avatar");

    return client.PUT("/api/v1/me/avatar", { body: { path } });
}
