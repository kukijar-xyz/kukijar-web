import { metadata } from "../../meta";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { Heading, Stack } from "../../components/ui";
import { FollowedTracks } from "./components/followed-tracks";

export const loader = ({ request }: LoaderFunctionArgs) =>
    page(async () => {
        await requireViewer(request);

        return result(api(request).GET("/api/v1/me/following"));
    });

export const meta = () => metadata("Tracks you follow · kukijar");

export default function Following() {
    const { tracks } = useLoaderData<typeof loader>();

    return (
        <Stack>
            <Heading>Tracks you follow</Heading>
            <FollowedTracks tracks={tracks} />
        </Stack>
    );
}
