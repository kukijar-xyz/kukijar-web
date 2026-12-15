import { useState } from "react";
import {
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { ApiButton } from "../components/api-form";
import { Card, Heading, LinkButton, Row, Stack, Text } from "../components/ui";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    const p = await result(
      api(request).GET("/api/v1/posts/{id}", {
        params: { path: { id: params.id! } },
      }),
    );
    if (!p.own) {
      throw new Response("Not allowed", { status: 403 });
    }
    return p;
  });
export default function DeletePost() {
  const p = useLoaderData<typeof loader>();
  const [deleted, setDeleted] = useState(false);
  const navigate = useNavigate();
  return (
    <Card>
      <Stack>
        <Heading>{deleted ? "Kuki deleted" : "Delete this kuki?"}</Heading>
        <Text>
          {deleted
            ? "It is gone from your track, feeds, Explore and RSS. Undo works until you leave this page."
            : "It disappears from your track, your followers’ feeds, Explore, RSS and everyone’s saved lists. Its reactions go with it."}
        </Text>
        <Row>
          {deleted ? (
            <ApiButton
              action={() =>
                client.POST("/api/v1/posts/{id}/restore", {
                  params: { path: { id: p.id! } },
                })
              }
              refresh={false}
              onSuccess={() => navigate("/p/" + p.id)}
              pending="Restoring…"
              variant="primary"
            >
              Undo
            </ApiButton>
          ) : (
            <ApiButton
              action={() =>
                client.DELETE("/api/v1/posts/{id}", {
                  params: { path: { id: p.id! } },
                })
              }
              refresh={false}
              onSuccess={() => setDeleted(true)}
              pending="Deleting…"
              variant="danger"
            >
              Delete kuki
            </ApiButton>
          )}
          <LinkButton
            to={
              deleted ? `/@${p.author?.handle}/${p.track?.slug}` : "/p/" + p.id
            }
          >
            {deleted ? "Back to your track" : "Cancel"}
          </LinkButton>
        </Row>
        <Text muted>Deleting doesn’t give back today’s kuki.</Text>
      </Stack>
    </Card>
  );
}
