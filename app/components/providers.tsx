import { LinkButton } from "./ui";

export function Providers({ next }: { next: string }) {
  return (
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
  );
}
