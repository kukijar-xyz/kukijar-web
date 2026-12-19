import { storedPNG } from "@api/media.server";

// Each version of a card is rendered once and kept in the bucket under cards/.
// A URL with the current version never shows a different card, so clients keep it for a year.
export async function cardResponse(
    request: Request,
    name: string,
    version: string,
    render: () => Promise<Uint8Array>,
) {
    const png = await storedPNG(`cards/${name}-${version}.png`, render);
    let cache = "public, max-age=3600";

    if (new URL(request.url).searchParams.get("v") === version) {
        cache = "public, max-age=31536000, immutable";
    }

    return new Response(new Uint8Array(png), {
        headers: { "Content-Type": "image/png", "Cache-Control": cache },
    });
}
