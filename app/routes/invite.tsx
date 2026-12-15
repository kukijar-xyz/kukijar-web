import {
  redirect,
  useActionData,
  useLoaderData,
  type ActionFunctionArgs,
  type LoaderFunctionArgs,
} from "react-router";
import { page } from "../api/forms.server";
import { api, checkOrigin, result, viewer } from "../api/http.server";
import { Form } from "../components/form";
import { Brand } from "../components/shell";
import {
  Avatar,
  Button,
  Card,
  Heading,
  LinkButton,
  Stack,
  Text,
  TextLink,
} from "../components/ui";
export const loader = ({ request, params }: LoaderFunctionArgs) =>
  page(async () => ({
    invite: await result(
      api(request).GET("/api/v1/invites/{code}", {
        params: { path: { code: params.code! } },
      }),
    ),
    me: await viewer(request),
  }));
export const action = async ({ request, params }: ActionFunctionArgs) => {
  checkOrigin(request);
  await result(
    api(request).POST("/api/v1/invites/{code}/accept", {
      params: { path: { code: params.code! } },
    }),
  );
  return redirect("/tracks/new", 303);
};
export default function Invite() {
  const { invite: i, me } = useLoaderData<typeof loader>();
  useActionData<typeof action>();
  return (
    <main id="main" className="mx-auto max-w-center p-6">
      <Stack>
        <Brand />
        <Card>
          <Stack>
            <Avatar person={i.inviter} />
            <Heading>
              {i.inviter?.name} invited you to learn and build in public on
              kukijar
            </Heading>
            <Text>{i.note}</Text>
            {i.state === "valid" ? (
              <>
                <Heading level={2}>Start as a full member</Heading>
                <Text>
                  You skip probation. Your kukis show in feeds, on Explore and
                  on topic pages from the first one. You get 2 invites of your
                  own when you accept.
                </Text>
                <TextLink to="/rules">Read the full house rules</TextLink>
                {me ? (
                  <Form method="post">
                    <Button variant="primary">
                      Accept invite and start a track
                    </Button>
                  </Form>
                ) : (
                  <LinkButton
                    to={
                      "/login?next=" + encodeURIComponent("/invite/" + i.code)
                    }
                    variant="primary"
                  >
                    Sign in to accept
                  </LinkButton>
                )}
              </>
            ) : (
              <>
                <Text>
                  This invitation is {i.state}. You can still sign in without an
                  invite and start on probation.
                </Text>
                <LinkButton to="/login">Sign in without an invite</LinkButton>
              </>
            )}
          </Stack>
        </Card>
        <TextLink to="/explore">Not now, just let me read</TextLink>
      </Stack>
    </main>
  );
}
