import { metadata } from "../../meta";
import { useState } from "react";
import { Mail, ChevronLeft } from "lucide-react";
import { Link, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { useViewer } from "../../context";
import { EmptyState, TextLink } from "../../components/ui";
import { InviteForm } from "./components/invite-form";
import { InviteRow } from "./components/invite-row";

export const loader = ({ request }: LoaderFunctionArgs) =>
    page(async () => {
        await requireViewer(request);

        return result(api(request).GET("/api/v1/invites"));
    });

export const meta = () => metadata("Invites · kukijar");

export default function Invites() {
    const data = useLoaderData<typeof loader>();
    const me = useViewer();
    const [created, setCreated] = useState<string>();
    const profile = "/@" + me?.handle;

    return (
        <div className="invite-page leading-ui">
            <header className="max-desktop:-mx-3 max-desktop:flex max-desktop:min-h-16.25 max-desktop:items-center max-desktop:gap-4.5 max-desktop:border-b max-desktop:border-line max-desktop:bg-subtle max-desktop:px-5">
                <Link
                    className="flex items-center gap-0.5 text-sm leading-ui text-secondary"
                    to={profile}
                    aria-label="Your profile"
                >
                    <ChevronLeft size={18} />
                    <span className="max-desktop:hidden">Your profile</span>
                </Link>
                <h1 className="text-lg leading-ui font-bold tracking-tight desktop:mt-4.5 desktop:mb-1.5 desktop:text-title">
                    Invite someone
                </h1>
            </header>
            <p>
                You have {data.left} {data.left === 1 ? "invite" : "invites"} to give.
            </p>
            <InviteForm
                key={created}
                probation={data.probation}
                left={data.left}
                onCreated={setCreated}
            />
            <h2 className="mx-1 mt-5.5 mb-3.5 text-xs leading-ui font-semibold tracking-eyebrow text-muted uppercase desktop:mx-0 desktop:mt-5 desktop:mb-2.5 desktop:text-caption">
                Your invites
            </h2>
            {!!data.invites?.length && (
                <section className="rounded-card border border-line bg-card">
                    {data.invites?.map((item) => (
                        <InviteRow key={item.code} invite={item} created={item.code === created} />
                    ))}
                </section>
            )}
            {!data.invites?.length && <EmptyState icon={Mail} title="No invites yet." />}
            <aside className="mt-3.5 mb-4 rounded-card border border-line bg-card p-4 desktop:mt-8 desktop:p-4.5">
                <h2 className="mb-2.5 text-xs leading-ui font-semibold tracking-eyebrow text-muted uppercase desktop:text-caption">
                    Inviting means vouching
                </h2>
                <ul className="list-disc text-sm leading-intro text-body desktop:pl-4.5">
                    <li>Their profile shows “Invited by {me?.name}”.</li>
                    <li>
                        They skip probation and start as full members, so their kukis reach Explore
                        right away.
                    </li>
                    <li>Moderators can see who invited whom.</li>
                    <li>Invite people who learn and build in public honestly, in any field.</li>
                </ul>
            </aside>
            <footer className="text-caption leading-normal text-secondary max-desktop:hidden">
                You earn more invites when readers value your cookies: positive reactions and saves.
                You’ll get a notification.
                <TextLink className="mt-2.5 block font-semibold text-content" to={profile}>
                    See your standing →
                </TextLink>
            </footer>
        </div>
    );
}
