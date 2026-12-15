import { useEffect } from "react";
import { redirect, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { safeNext, viewer } from "../api/http.server";
import { Brand } from "../components/shell";
import {
  Card,
  Heading,
  LinkButton,
  Stack,
  Status,
  Text,
  TextLink,
} from "../components/ui";
import { metadata } from "../meta";
export async function loader({ request }: LoaderFunctionArgs) {
  const u = new URL(request.url);
  if (await viewer(request)) {
    throw redirect(safeNext(u.searchParams.get("next")));
  }
  return {
    next: safeNext(u.searchParams.get("next")),
    cancelled: u.searchParams.get("cancelled") === "1",
    signedout: u.searchParams.get("signedout") === "1",
  };
}
export const meta = () =>
  metadata("Sign in · kukijar", "Learn and build in public.", undefined, true);
export default function Login() {
  const { next, cancelled, signedout } = useLoaderData<typeof loader>();
  useEffect(() => {
    if (signedout) {
      for (const k of Object.keys(localStorage)) {
        if (k.startsWith("kk-draft:")) {
          localStorage.removeItem(k);
        }
      }
    }
  }, [signedout]);
  return (
    <main id="main" className="mx-auto max-w-center px-4 py-12">
      <Stack>
        <Brand />
        <Card>
          <Stack>
            <Heading>Sign in to kukijar</Heading>
            <Text>
              Learn and build in public. Follow the tracks you want, react and
              save. New here? Signing in creates your account.
            </Text>
            <Status error>
              {cancelled ? "Sign-in was cancelled. Try again." : null}
            </Status>
            <LinkButton
              reloadDocument
              to={"/auth/github?next=" + encodeURIComponent(next)}
              variant="primary"
              size="large"
            >
              Continue with GitHub
            </LinkButton>
            <LinkButton
              reloadDocument
              to={"/auth/google?next=" + encodeURIComponent(next)}
              size="large"
            >
              Continue with Google
            </LinkButton>
          </Stack>
        </Card>
        <Text muted>
          Want to post? Anyone can post. Sign in, then start a track. New
          members start on probation. Got an invite from a member? Open its link
          to skip probation.
        </Text>
        <TextLink to="/explore">Explore kukijar</TextLink>
      </Stack>
    </main>
  );
}
