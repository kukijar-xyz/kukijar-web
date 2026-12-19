export function linkAddress(value: string) {
    const trimmed = value.trim();

    if (!trimmed || /\s/.test(trimmed)) {
        return null;
    }

    try {
        const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`);

        if (
            ["http:", "https:"].includes(url.protocol) &&
            url.hostname &&
            !url.username &&
            !url.password
        ) {
            return url.href;
        }

        return null;
    } catch {
        return null;
    }
}
