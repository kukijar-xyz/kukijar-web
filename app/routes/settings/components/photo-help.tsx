export function PhotoHelp({ hasPhoto }: { hasPhoto: boolean }) {
    if (hasPhoto) {
        return (
            <>
                <span className="max-desktop:hidden">
                    Shown on your profile, kukis and in the top bar.
                </span>
                <span className="desktop:hidden">Shown on your profile and kukis.</span>
            </>
        );
    }

    return (
        <>
            JPEG, PNG or WebP, up to 5 MB.{" "}
            <span className="max-desktop:hidden">We crop it to a square. </span>
            Without a photo, your initials are shown on your color.
        </>
    );
}
