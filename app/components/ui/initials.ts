export function initialsFor(name: string) {
    const words = name.trim().split(/\s+/).slice(0, 2);

    let initials: string;

    if (words.length === 1) {
        initials = Array.from(words[0]).slice(0, 2).join("");
    } else {
        initials = words.map((word) => Array.from(word)[0]).join("");
    }

    return initials.toUpperCase();
}
