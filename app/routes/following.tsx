import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { FollowButton } from "../components/follow-button";
import { Card, Heading, Row, Stack, Text, TextLink } from "../components/ui";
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
            <FollowButton id={t.id!} following />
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
