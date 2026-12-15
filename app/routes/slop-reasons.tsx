import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { page } from "../api/forms.server";
import { Card, Heading, Stack, Text, TextLink } from "../components/ui";
import { PostContent } from "../components/post-content";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    return result(api(request).GET("/api/v1/me/slop-reasons"));
  });
export default function Reasons() {
  const d = useLoaderData<typeof loader>();
  return (
    <Stack>
      <Heading>Slop reasons</Heading>
      <Text>Only you and moderators see this. Readers stay anonymous.</Text>
      {d.posts?.map((p) => (
        <Card key={p.post_id}>
          <Stack>
            <TextLink to={"/p/" + p.post_id}>{p.track_title}</TextLink>
            <PostContent html={p.post_html} />
            {p.reasons?.map((r, i) => (
              <Text key={i}>{r.text}</Text>
            ))}
          </Stack>
        </Card>
      ))}
    </Stack>
  );
}
