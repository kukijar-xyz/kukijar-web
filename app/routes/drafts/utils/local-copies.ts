// Drafts with changes that are only in this browser's storage.
export function localCopies(user: string) {
    const prefix = `kk-draft:${user}:`;

    return Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .map((key) => {
            const value = JSON.parse(localStorage.getItem(key) || "{}");

            return {
                id: key.slice(prefix.length),
                title:
                    typeof value.content?.title === "string" && value.content.title
                        ? value.content.title
                        : "Untitled draft",
            };
        });
}
