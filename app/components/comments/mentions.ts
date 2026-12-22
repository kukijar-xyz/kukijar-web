const empty = new Set(["br", "hr", "img", "input", "wbr", "source"]);

// The API sends sanitized HTML and the handles that are real members; link only those,
// and never inside code, formulas or an existing link.
export function linkMentions(html: string, mentions: string[] = []) {
    if (!mentions.length) {
        return html;
    }

    const known = new Set(mentions.map((handle) => handle.toLowerCase()));
    // One entry per open element: whether text inside it stays as it is.
    const open: boolean[] = [];

    return html
        .split(/(<[^>]+>)/)
        .map((part) => {
            const tag = /^<(\/?)([a-z][\w-]*)/i.exec(part);

            if (tag) {
                const name = tag[2].toLowerCase();

                if (tag[1]) {
                    open.pop();
                } else if (!empty.has(name) && !part.endsWith("/>")) {
                    open.push(
                        ["a", "code", "pre"].includes(name) || /class="[^"]*\bmath\b/.test(part),
                    );
                }

                return part;
            }

            if (open.includes(true)) {
                return part;
            }

            return part.replace(/(^|[^\w.@])@([\w.]*\w)/g, (match, before, handle) =>
                known.has(handle.toLowerCase())
                    ? `${before}<a class="mention" href="/@${handle.toLowerCase()}">@${handle}</a>`
                    : match,
            );
        })
        .join("");
}
