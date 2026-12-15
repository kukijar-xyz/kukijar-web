import { Form } from "../components/form";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { page } from "../api/forms.server";
import {
  Card,
  Heading,
  Input,
  Button,
  Row,
  Stack,
  TextLink,
  Tabs,
  Text,
} from "../components/ui";
import { PostContent } from "../components/post-content";
import { metadata } from "../meta";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    await requireViewer(request);
    const q = new URL(request.url).searchParams;
    return {
      q: q.get("q") || "",
      type: q.get("type") || "",
      results: await result(
        api(request).GET("/api/v1/search", {
          params: {
            query: {
              q: q.get("q") || "",
              type: (q.get("type") || undefined) as
                "tracks" | "topics" | "people" | "kukis" | undefined,
            },
          },
        }),
      ),
    };
  });
export const meta = () =>
  metadata(
    "Search · kukijar",
    "Search tracks, topics, people.",
    undefined,
    true,
  );
export default function Search() {
  const { q, type, results: r } = useLoaderData<typeof loader>();
  return (
    <Stack>
      <Heading>Search</Heading>
      <Form method="get">
        <Row>
          <Input
            aria-label="Search"
            name="q"
            defaultValue={q}
            placeholder="Search tracks, topics, people"
          />
          <Button type="submit" variant="primary">
            Search
          </Button>
          <TextLink to="/explore">Cancel</TextLink>
        </Row>
      </Form>
      <Tabs
        value={type}
        items={["", "tracks", "topics", "people", "kukis"].map((value) => ({
          value,
          label: value || "All",
          to: "?q=" + encodeURIComponent(q) + "&type=" + value,
        }))}
      />
      {r.tracks?.map((t) => (
        <Card key={t.id}>
          <TextLink to={`/@${t.owner?.handle}/${t.slug}`}>{t.title}</TextLink>
          <Text muted>by {t.owner?.name}</Text>
        </Card>
      ))}
      {r.topics?.map((t) => (
        <Card key={t.slug}>
          <TextLink to={"/t/" + t.slug}>{t.name}</TextLink>
        </Card>
      ))}
      {r.people?.map((p) => (
        <Card key={p.handle}>
          <TextLink to={"/@" + p.handle}>{p.name}</TextLink>
          <Text>{p.bio}</Text>
        </Card>
      ))}
      {r.kukis?.map((k) => (
        <Card key={k.id}>
          <TextLink to={"/p/" + k.id}>Kuki by {k.author?.name}</TextLink>
          <PostContent html={k.html} />
        </Card>
      ))}
    </Stack>
  );
}
