import { LinkButton } from "./ui";

export function Providers({ next }: { next: string }) {
    return (
        <div className="grid gap-3">
            <LinkButton
                reloadDocument
                to={"/auth/github?next=" + encodeURIComponent(next)}
                variant="primary"
                className="h-12 gap-2.5 rounded-xl bg-provider text-label leading-ui hover:brightness-94 dark:bg-ink"
            >
                <span
                    className="size-5 bg-current [mask:url(/static/github.svg)_center/contain_no-repeat]"
                    aria-hidden="true"
                />
                Continue with GitHub
            </LinkButton>
            <LinkButton
                reloadDocument
                className="h-12 gap-2.5 rounded-xl border-google-line text-label leading-ui text-google-ink hover:bg-card hover:brightness-94"
                to={"/auth/google?next=" + encodeURIComponent(next)}
            >
                <img src="/static/google.svg" alt="" width="20" height="20" />
                Continue with Google
            </LinkButton>
        </div>
    );
}

export function providerLabel(provider?: string) {
    switch (provider) {
        case "github":
            return "GitHub";
        case "google":
            return "Google";
        case "apple":
            return "Apple";
        default:
            return provider;
    }
}
