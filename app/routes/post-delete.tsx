import { Form } from "../components/form";
import {
  useActionData,
  useLoaderData,
  redirect,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { mutation, page, value } from "../api/forms.server";
import {
  Button,
  Card,
  Heading,
  LinkButton,
  Row,
  Stack,
  Status,
  Text,
} from "../components/ui";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    const p = await result(
      api(request).GET("/api/v1/posts/{id}", {
        params: { path: { id: params.id! } },
      }),
    );
    if (!p.own) throw new Response("Not allowed", { status: 403 });
    return p;
  });
export const action = ({ request, params }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    if (value(f, "intent") === "restore") {
      await result(
        api(request).POST("/api/v1/posts/{id}/restore", {
          params: { path: { id: params.id! } },
        }),
      );
      return redirect("/p/" + params.id, 303);
    }
    await result(
      api(request).DELETE("/api/v1/posts/{id}", {
        params: { path: { id: params.id! } },
      }),
    );
    return { deleted: true };
  });
export function shouldRevalidate({ actionResult }: { actionResult?: unknown }) {
  return !(
    actionResult &&
    typeof actionResult === "object" &&
    "deleted" in actionResult
  );
}
export default function DeletePost() {
  const p = useLoaderData<typeof loader>(),
    a = useActionData<typeof action>();
  const deleted = a && "deleted" in a;
  return (
    <Card>
      <Stack>
        <Heading>{deleted ? "Kuki deleted" : "Delete this kuki?"}</Heading>
        <Text>
          {deleted
            ? "It is gone from your track, feeds, Explore and RSS. Undo works until you leave this page."
            : "It disappears from your track, your followers’ feeds, Explore, RSS and everyone’s saved lists. Its reactions go with it."}
        </Text>
        <Status error>{a && "error" in a ? a.error : null}</Status>
        <Form method="post">
          <Row>
            <Button
              name="intent"
              value={deleted ? "restore" : "delete"}
              variant={deleted ? "primary" : "danger"}
            >
              {deleted ? "Undo" : "Delete kuki"}
            </Button>
            <LinkButton
              to={
                deleted
                  ? `/@${p.author?.handle}/${p.track?.slug}`
                  : "/p/" + p.id
              }
            >
              {deleted ? "Back to your track" : "Cancel"}
            </LinkButton>
          </Row>
        </Form>
        <Text muted>Deleting doesn’t give back today’s kuki.</Text>
      </Stack>
    </Card>
  );
}
