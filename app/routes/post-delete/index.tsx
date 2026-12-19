import { metadata } from "../../meta";
import { useState } from "react";
import { useLoaderData, useNavigate, type LoaderFunctionArgs } from "react-router";
import type { DeletedPost } from "../../api/types";
import { client } from "../../api/client";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { ApiButton } from "../../components/api-form";
import { Card, Heading, LinkButton, Row, Stack, Text } from "../../components/ui";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
    page(async () => {
        await requireViewer(request);

        const post = await result(
            api(request).GET("/api/v1/posts/{id}", {
                params: { path: { id: params.id! } },
            }),
        );

        if (!post.own) {
            throw new Response("Not allowed", { status: 403 });
        }

        return post;
    });

export const meta = () => metadata("Delete kuki · kukijar");

export default function DeletePost() {
    const post = useLoaderData<typeof loader>();
    const [deleted, setDeleted] = useState<DeletedPost>();
    const navigate = useNavigate();

    if (deleted) {
        const track = deleted.track;
        const id = deleted.id ?? post.id!;
        const handle = track?.handle ?? post.author?.handle;
        const slug = track?.slug ?? post.track?.slug;

        return (
            <Card>
                <Stack>
                    <Heading>Kuki deleted</Heading>
                    {deleted.label && <Text>{deleted.label}</Text>}
                    {track?.title && deleted.total != null && (
                        <Text muted>
                            {track.title} · {deleted.total} {deleted.total === 1 ? "kuki" : "kukis"}{" "}
                            left
                        </Text>
                    )}
                    <Text>
                        It is gone from your track, feeds, Explore and RSS. Undo works until you
                        leave this page.
                    </Text>
                    <Row>
                        <ApiButton
                            action={() =>
                                client.POST("/api/v1/posts/{id}/restore", {
                                    params: { path: { id } },
                                })
                            }
                            refresh={false}
                            onSuccess={() => navigate("/p/" + id, { replace: true })}
                            pending="Restoring…"
                            variant="primary"
                        >
                            Undo
                        </ApiButton>
                        <LinkButton to={`/@${handle}/${slug}`}>Back to your track</LinkButton>
                    </Row>
                    <Text muted>Deleting doesn’t give back today’s kuki.</Text>
                </Stack>
            </Card>
        );
    }

    return (
        <Card>
            <Stack>
                <Heading>Delete this kuki?</Heading>
                <Text>
                    It disappears from your track, your followers’ feeds, Explore, RSS and
                    everyone’s saved lists. Its reactions go with it.
                </Text>
                <Row>
                    <ApiButton
                        action={() =>
                            client.DELETE("/api/v1/posts/{id}", {
                                params: { path: { id: post.id! } },
                            })
                        }
                        refresh={false}
                        onSuccess={({ data }) => setDeleted(data)}
                        pending="Deleting…"
                        variant="danger"
                    >
                        Delete kuki
                    </ApiButton>
                    <LinkButton to={"/p/" + post.id}>Cancel</LinkButton>
                </Row>
                <Text muted>Deleting doesn’t give back today’s kuki.</Text>
            </Stack>
        </Card>
    );
}
