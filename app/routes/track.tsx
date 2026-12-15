import { Form } from "../components/form";
import {
  useLoaderData,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result, appOrigin } from "../api/http.server";
import { mutation, page, value } from "../api/forms.server";
import {
  Avatar,
  Button,
  Heading,
  LinkButton,
  Row,
  Select,
  Stack,
  Tabs,
  Text,
  TextLink,
  Dialog,
} from "../components/ui";
import { Pagination, PostCard } from "../components/posts";
import { metadata } from "../meta";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => {
    if (!params.handle?.startsWith("@"))
      throw new Response("Not found", { status: 404 });
    const detail = await result(
      api(request).GET("/api/v1/users/{handle}/tracks/{slug}", {
        params: {
          path: { handle: params.handle.slice(1), slug: params.slug! },
          query: {
            cursor:
              new URL(request.url).searchParams.get("cursor") || undefined,
          },
        },
      }),
    );
    const followers =
      detail.is_owner && detail.track?.id
        ? await result(
            api(request).GET("/api/v1/tracks/{id}/followers", {
              params: { path: { id: detail.track.id } },
            }),
          )
        : null;
    return {
      detail,
      followers,
      url: appOrigin(request) + new URL(request.url).pathname,
    };
  });
export const action = ({ request, params }: ActionFunctionArgs) =>
  mutation(request, async (f) => {
    const detail = await result(
      api(request).GET("/api/v1/users/{handle}/tracks/{slug}", {
        params: {
          path: { handle: params.handle!.slice(1), slug: params.slug! },
        },
      }),
    );
    await result(
      api(request).PUT("/api/v1/tracks/{id}/status", {
        params: { path: { id: detail.track!.id! } },
        body: {
          status: value(f, "status") as "active" | "paused" | "completed",
        },
      }),
    );
    return redirect(new URL(request.url).pathname, 303);
  });
export const meta = ({
  loaderData: data,
}: {
  loaderData?: Awaited<ReturnType<typeof loader>>;
}) =>
  metadata(
    (data?.detail.track?.title || "Track") + " · kukijar",
    data?.detail.track?.description,
    data?.url,
    false,
    data?.url + "/rss.xml",
  );
export default function Track() {
  const { detail: d, followers } = useLoaderData<typeof loader>();
  const base = `/@${d.owner?.handle}/${d.track?.slug}`;
  return (
    <Stack>
      <Row className="justify-between">
        <Row>
          <Avatar person={d.owner} size="small" />
          <TextLink to={"/@" + d.owner?.handle}>{d.owner?.name}</TextLink>
        </Row>
        <TextLink to={base + "/rss.xml"} reloadDocument>
          RSS
        </TextLink>
      </Row>
      <Heading>{d.track?.title}</Heading>
      <Text>{d.track?.description}</Text>
      {d.is_owner ? (
        <Row>
          <LinkButton to={"/write?track=" + d.track?.id} variant="ghost">
            Post a kuki
          </LinkButton>
          <LinkButton to={"/tracks/" + d.track?.id + "/edit"} variant="ghost">
            Edit track
          </LinkButton>
          <Dialog
            title="Track followers"
            trigger={
              <Button variant="ghost">
                {d.followers} followers · Only you
              </Button>
            }
          >
            <Stack>
              {followers?.people?.map((p) => (
                <TextLink key={p.handle} to={"/@" + p.handle}>
                  {p.name}
                </TextLink>
              ))}
            </Stack>
          </Dialog>
          <Form method="post">
            <Row>
              <Select
                aria-label="Track status"
                name="status"
                defaultValue={d.track?.status}
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </Select>
              <Button type="submit">Save status</Button>
            </Row>
          </Form>
        </Row>
      ) : (
        <Form action={"/tracks/" + d.track?.id + "/follow"} method="post">
          <input type="hidden" name="next" value={base} />
          <Button name="intent" value={d.following ? "unfollow" : "follow"}>
            {d.following ? "Following" : "Follow track"}
          </Button>
        </Form>
      )}
      <Tabs
        value="kukis"
        items={[
          { value: "kukis", label: "Kukis", to: base },
          { value: "roadmap", label: "Roadmap", to: base + "/roadmap" },
        ]}
      />
      {d.items?.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      <Pagination next={d.next} />
    </Stack>
  );
}
