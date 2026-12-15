import { Form } from "../components/form";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { api, result, appOrigin } from "../api/http.server";
import { page } from "../api/forms.server";
import type { ThreadData } from "../api/types";
import {
  Avatar,
  Card,
  Heading,
  LinkButton,
  Row,
  Stack,
  Text,
  TextLink,
  Dialog,
  Button,
} from "../components/ui";
import { ReactBar, date } from "../components/posts";
import { PostContent } from "../components/post-content";
import { metadata } from "../meta";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => ({
    post: (await result(
      api(request).GET("/api/v1/posts/{id}", {
        params: { path: { id: params.id! } },
      }),
    )) as ThreadData,
    url: appOrigin(request) + new URL(request.url).pathname,
  }));
export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    (data?.post.title || "Kuki") + " · kukijar",
    "A kuki by " + (data?.post.author?.name || ""),
    data?.url,
  );
export default function Post() {
  const { post: p } = useLoaderData<typeof loader>();
  return (
    <Stack>
      <Row className="justify-between">
        <TextLink to={`/@${p.author?.handle}/${p.track?.slug}`}>
          {p.track?.title}
        </TextLink>
        {p.own && (
          <Row>
            <LinkButton to={"/p/" + p.id + "/edit"} variant="ghost">
              Edit
            </LinkButton>
            <LinkButton to={"/p/" + p.id + "/delete"} variant="ghost">
              Delete
            </LinkButton>
          </Row>
        )}
      </Row>
      {p.title && <Heading>{p.title}</Heading>}
      <Row>
        <Avatar person={p.author} />
        <Stack className="gap-0">
          <TextLink to={"/@" + p.author?.handle}>{p.author?.name}</TextLink>
          <Text muted>{date(p.created_at)}</Text>
        </Stack>
      </Row>
      {p.chunks?.map((ch, i) => (
        <Card key={i}>
          <PostContent html={ch.html} />
        </Card>
      ))}
      <ReactBar post={p} />
      {p.own && p.reactors && (
        <Dialog
          sheet
          title="Reactions"
          description="Only you see who reacted and how many. Slop stays anonymous."
          trigger={<Button>See who reacted</Button>}
        >
          <Stack>
            <Text>{p.reactors.total} positive reactions</Text>
            {p.reactors.people?.map((r, i) => (
              <Row key={i}>
                <Avatar person={r} />
                <TextLink to={"/@" + r.handle}>{r.name}</TextLink>
                <Text muted>{r.kind}</Text>
              </Row>
            ))}
          </Stack>
        </Dialog>
      )}
      {p.slop_reasons?.map((r, i) => (
        <Card key={i}>
          <Text>{r.text}</Text>
        </Card>
      ))}
      <Row className="justify-between">
        {p.prev && <TextLink to={"/p/" + p.prev.id}>Previous kuki</TextLink>}
        {p.next && <TextLink to={"/p/" + p.next.id}>Next kuki</TextLink>}
      </Row>
      <Card>
        <Heading level={2}>{p.track?.title}</Heading>
        <Form action={"/tracks/" + p.track?.id + "/follow"} method="post">
          <input type="hidden" name="next" value={"/p/" + p.id} />
          <Button name="intent" value={p.following ? "unfollow" : "follow"}>
            {p.following ? "Following" : "Follow track"}
          </Button>
        </Form>
      </Card>
    </Stack>
  );
}
