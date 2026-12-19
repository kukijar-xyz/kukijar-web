import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { appOrigin } from "../../api/http.server";
import { metadata } from "../../meta";
import { HouseRules } from "./components/house-rules";
import { PrivacyPolicy } from "./components/privacy-policy";

export function loader({ request, url }: LoaderFunctionArgs) {
    const kind = url.pathname === "/privacy" ? "privacy" : "rules";

    return {
        kind,
        title: kind === "privacy" ? "Privacy" : "House rules",
        url: appOrigin(request) + "/" + kind,
    };
}

export const meta = ({ loaderData: data }: { loaderData?: ReturnType<typeof loader> }) => {
    let description =
        "How kukijar works: tracks, probation, reactions, folding, trust and invites.";

    if (data?.kind === "privacy") {
        description = "What kukijar collects, what is public, and your choices.";
    }

    return metadata((data?.title || "kukijar") + " · kukijar", description, data?.url);
};

export default function Policy() {
    const { kind, title } = useLoaderData<typeof loader>();
    const rules = kind === "rules";

    return (
        <article
            className={
                "policy grid grid-cols-1 gap-3 text-label leading-copy wrap-anywhere text-body " +
                kind
            }
        >
            <header className="max-desktop:px-1.5 max-desktop:pt-4 max-desktop:pb-1">
                {rules && (
                    <span className="leading-none" aria-hidden="true">
                        🍪
                    </span>
                )}
                <h1 className="font-bold text-ink">{title}</h1>
                <p>
                    {rules
                        ? "How kukijar works, in two minutes."
                        : "Last updated December 11, 2026"}
                </p>
            </header>
            {rules ? <HouseRules /> : <PrivacyPolicy />}
        </article>
    );
}
