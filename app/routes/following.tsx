import { Form } from "../components/form";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { page } from "../api/forms.server";
import {
  Button,
  Card,
  Heading,
  Stack,
  Text,
  TextLink,
  Row,
} from "../components/ui";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    return result(api(request).GET("/api/v1/me/following"));
  });
export default function Following() {
  const { tracks } = useLoaderData<typeof loader>();
  return (
    <Stack>
      <Heading>Tracks you follow</Heading>
      {tracks?.map((t) => (
        <Card key={t.id}>
          <Row className="justify-between">
            <TextLink to={`/@${t.owner?.handle}/${t.slug}`}>{t.title}</TextLink>
            <Form method="post" action={"/tracks/" + t.id + "/follow"}>
              <input type="hidden" name="next" value="/following" />
              <Button name="intent" value="unfollow">
                Unfollow
              </Button>
            </Form>
          </Row>
          <Text muted>
            {t.owner?.name} · {t.status}
          </Text>
        </Card>
      ))}
      {!tracks?.length && (
        <Text>
          You aren’t following any tracks yet.{" "}
          <TextLink to="/explore">Explore</TextLink>
        </Text>
      )}
    </Stack>
  );
}
