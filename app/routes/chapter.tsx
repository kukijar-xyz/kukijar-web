import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { api, result } from "../api/http.server";
import { page } from "../api/forms.server";
import {
  Heading,
  LinkButton,
  Row,
  Stack,
  Text,
  TextLink,
} from "../components/ui";
import { PostCard, Pagination } from "../components/posts";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(() =>
    result(
      api(request).GET("/api/v1/reads/{slug}/chapters/{n}", {
        params: {
          path: { slug: params.slug!, n: Number(params.n) },
          query: {
            cursor:
              new URL(request.url).searchParams.get("cursor") || undefined,
          },
        },
      }),
    ),
  );
export default function Chapter() {
  const d = useLoaderData<typeof loader>();
  return (
    <Stack>
      <TextLink to={"/reads/" + d.read?.slug}>{d.read?.title}</TextLink>
      <Heading>{d.chapter?.title}</Heading>
      <Text muted>
        {d.chapter?.open ? "Open now" : "Opens " + d.chapter?.opens_on}
      </Text>
      {d.step_id && (
        <LinkButton
          to={"/write?track=" + d.read?.track?.id + "&step=" + d.step_id}
          variant="primary"
        >
          Post a kuki
        </LinkButton>
      )}
      {d.items?.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      <Pagination next={d.next} />
      <Row>
        {d.prev_chapter && (
          <TextLink to={"/reads/" + d.read?.slug + "/" + d.prev_chapter.n}>
            Previous chapter
          </TextLink>
        )}
        {d.next_chapter && (
          <TextLink to={"/reads/" + d.read?.slug + "/" + d.next_chapter.n}>
            Next chapter
          </TextLink>
        )}
      </Row>
    </Stack>
  );
}
