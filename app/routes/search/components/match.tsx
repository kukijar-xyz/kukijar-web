export function Match({ text = "", query }: { text?: string; query: string }) {
    const start = text.toLowerCase().indexOf(query.toLowerCase());

    if (!query || start < 0) {
        return text;
    }

    const end = start + query.length;

    return (
        <>
            {text.slice(0, start)}
            <mark>{text.slice(start, end)}</mark>
            {text.slice(end)}
        </>
    );
}
