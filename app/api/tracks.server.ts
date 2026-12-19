import { api, requireViewer, result } from "./http.server";

export async function ownedTrack(request: Request, id: string) {
    const me = await requireViewer(request);

    const profile = await result(
        api(request).GET("/api/v1/users/{handle}", {
            params: { path: { handle: me.handle! } },
        }),
    );

    const track = profile.tracks?.find((profileTrack) => profileTrack.id === id);

    if (!track) {
        throw new Response("Not found", { status: 404 });
    }

    return { me, track };
}
