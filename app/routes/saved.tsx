import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { api, result, requireViewer } from "../api/http.server";
import { page } from "../api/forms.server";
import { Heading, Stack, Tabs, Text } from "../components/ui";
import { PostCard, Pagination } from "../components/posts";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    const me = await requireViewer(request);
    return {
      me,
      saved: await result(
        api(request).GET("/api/v1/me/saved", {
          params: {
            query: {
              cursor:
                new URL(request.url).searchParams.get("cursor") || undefined,
            },
          },
        }),
      ),
    };
  });
export default function Saved() {
  const { me, saved } = useLoaderData<typeof loader>();
  return (
    <Stack>
      <Heading>{me.name}</Heading>
      <Tabs
        value="saved"
        items={[
          { value: "tracks", label: "Tracks", to: "/@" + me.handle },
          { value: "saved", label: "Saved", to: "/saved" },
          { value: "drafts", label: "Drafts", to: "/drafts" },
        ]}
      />
      {saved.items?.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      {!saved.items?.length && <Text>No saved kukis yet.</Text>}
      <Pagination next={saved.next} />
    </Stack>
  );
}
