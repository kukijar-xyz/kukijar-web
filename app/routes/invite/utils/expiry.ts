export function expiry(value: string) {
    return new Date(value).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        timeZone: "UTC",
    });
}
