import { useState } from "react";
import { BookCover } from "../../../components/book-cover";
import { ErrorToast } from "../../../components/ui/error-toast";

export function CoverField({
    title,
    image,
    cover,
    setCover,
}: {
    title: string;
    image?: string;
    // An object URL of the file that the host picked, or "".
    cover: string;
    setCover: (cover: string) => void;
}) {
    const [coverError, setCoverError] = useState(0);

    return (
        <div className="book-upload flex items-center gap-3.5">
            <BookCover book={{ title, cover_url: image }} />
            <div className="flex min-w-0 flex-1 flex-col items-start">
                <strong>Cover</strong>
                <p>JPEG, PNG, GIF or WebP, up to 5 MB.</p>
                {coverError > 0 && (
                    <ErrorToast key={coverError} title="Couldn’t add the cover">
                        Choose a cover up to 5 MB.
                    </ErrorToast>
                )}
                <label
                    className="mt-2 inline-flex min-h-11 cursor-pointer items-center rounded-input border border-line-strong bg-card px-3.5 py-2 desktop:inline-block desktop:min-h-0 desktop:border-line desktop:bg-transparent"
                    htmlFor="cover"
                >
                    {cover ? "Change cover" : "Upload a cover"}
                </label>
                <input
                    id="cover"
                    type="file"
                    className="sr-only"
                    name="cover"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(event) => {
                        const file = event.target.files?.[0];

                        if (file && file.size > 5 * 1024 * 1024) {
                            event.target.value = "";
                            setCover("");
                            setCoverError((count) => count + 1);

                            return;
                        }

                        setCoverError(0);
                        setCover(file ? URL.createObjectURL(file) : "");
                    }}
                />
            </div>
        </div>
    );
}
