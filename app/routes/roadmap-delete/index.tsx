import { metadata } from "../../meta";
import { useLoaderData, useNavigate, type LoaderFunctionArgs } from "react-router";
import { client } from "../../api/client";
import { page } from "../../api/forms.server";
import { ownedTrack } from "../../api/tracks.server";
import { ApiButton } from "../../components/api-form";
import { Card, Heading, LinkButton, Row, Stack, Text } from "../../components/ui";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
    page(() => ownedTrack(request, params.id!));

export const meta = () => metadata("Delete roadmap · kukijar");

export default function DeleteRoadmap() {
    const { me, track } = useLoaderData<typeof loader>();
    const navigate = useNavigate();

    return (
        <Card>
            <Stack>
                <Heading>Delete roadmap?</Heading>
                <Text>The steps go away. Your kukis stay on the track.</Text>
                <>
                    <Row>
                        <ApiButton
                            variant="danger"
                            action={() =>
                                client.DELETE("/api/v1/tracks/{id}/roadmap", {
                                    params: { path: { id: track.id! } },
                                })
                            }
                            refresh={false}
                            onSuccess={() => navigate(`/@${me.handle}/${track.slug}`)}
                            pending="Deleting…"
                        >
                            Delete roadmap
                        </ApiButton>
                        <LinkButton to={"/tracks/" + track.id + "/roadmap/edit"}>Cancel</LinkButton>
                    </Row>
                </>
            </Stack>
        </Card>
    );
}
