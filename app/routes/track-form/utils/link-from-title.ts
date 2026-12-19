export function linkFromTitle(title: string) {
    return title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-/, "")
        .slice(0, 60)
        .replace(/-$/, "");
}
