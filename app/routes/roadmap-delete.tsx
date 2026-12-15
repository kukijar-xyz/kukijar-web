import { Form } from "../components/form";
import {
  useLoaderData,
  redirect,
  type LoaderFunctionArgs,
  type ActionFunctionArgs,
} from "react-router";
import { api, result } from "../api/http.server";
import { ownedTrack } from "../api/tracks.server";
import { mutation, page } from "../api/forms.server";
import {
  Button,
  Card,
  Heading,
  LinkButton,
  Row,
  Stack,
  Text,
} from "../components/ui";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(() => ownedTrack(request, params.id!));
export const action = ({ request, params }: ActionFunctionArgs) =>
  mutation(request, async () => {
    const { me, track } = await ownedTrack(request, params.id!);
    await result(
      api(request).DELETE("/api/v1/tracks/{id}/roadmap", {
        params: { path: { id: params.id! } },
      }),
    );
    return redirect(`/@${me.handle}/${track.slug}`, 303);
  });
export default function DeleteRoadmap() {
  const { track } = useLoaderData<typeof loader>();
  return (
    <Card>
      <Stack>
        <Heading>Delete roadmap?</Heading>
        <Text>The steps go away. Your kukis stay on the track.</Text>
        <Form method="post">
          <Row>
            <Button variant="danger">Delete roadmap</Button>
            <LinkButton to={"/tracks/" + track.id + "/roadmap/edit"}>
              Cancel
            </LinkButton>
          </Row>
        </Form>
      </Stack>
    </Card>
  );
}
