import { useEffect } from "react";
import { redirect, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { safeNext, viewer } from "../api/http.server";
import { Brand } from "../components/shell";
import { LinkButton, Status, TextLink } from "../components/ui";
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
    <main id="main" className="sign-in">
      <Brand />
      <section aria-labelledby="sign-in-title">
        <header>
          <h1 id="sign-in-title">Sign in to kukijar</h1>
          <p>
            Learn and build in public. Follow the tracks you want, react and
            save. New here? Signing in creates your account.
          </p>
        </header>
        <Status error>
          {cancelled ? "Sign-in was cancelled. Try again." : null}
        </Status>
        <div className="sign-in-providers">
          <LinkButton
            reloadDocument
            to={"/auth/github?next=" + encodeURIComponent(next)}
            variant="primary"
          >
            <span className="github-mark" aria-hidden="true" />
            Continue with GitHub
          </LinkButton>
          <LinkButton
            reloadDocument
            to={"/auth/google?next=" + encodeURIComponent(next)}
          >
            <img src="/static/google.svg" alt="" width="20" height="20" />
            Continue with Google
          </LinkButton>
        </div>
      </section>
      <aside>
        <span aria-hidden="true">🎟️</span>
        <p>
          <strong>Want to post?</strong> Anyone can post. Sign in, then start a
          track. New members start on probation. Got an invite from a member?
          Open its link to skip probation.
        </p>
      </aside>
      <TextLink to="/privacy">Privacy policy</TextLink>
    </main>
  );
}
