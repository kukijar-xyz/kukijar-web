import { metadata } from "../../meta";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, appOrigin, result, viewer } from "../../api/http.server";
import { AuthLayout } from "../../components/auth-layout";
import { Avatar, TextLink } from "../../components/ui";
import { ClosedInvite } from "./components/closed-invite";
import { InviteOffer } from "./components/invite-offer";
import { expiry } from "./utils/expiry";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
    page(async () => {
        const invite = await result(
            api(request).GET("/api/v1/invites/{code}", {
                params: { path: { code: params.code! } },
            }),
        );

        const handle = invite.inviter?.handle;

        let profile;

        if (handle && invite.state === "valid") {
            profile = await api(request).GET("/api/v1/users/{handle}", {
                params: { path: { handle } },
            });
        } else {
            profile = null;
        }

        return {
            invite,
            url: appOrigin(request) + "/invite/" + encodeURIComponent(params.code!),
            tracks: profile?.data?.tracks?.filter((track) => track.status === "active").slice(0, 2),
            me: await viewer(request),
        };
    });

export const meta = ({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) => {
    if (!data?.invite.inviter?.name) {
        return metadata("Invitation · kukijar");
    }

    const { invite, tracks, url } = data;
    const { name, photo_url } = data.invite.inviter;
    const first = name.split(" ")[0];
    const parts = [];

    if (invite.note) {
        parts.push(`“${invite.note}” — ${first}.`);
    }

    if (tracks?.length) {
        const titles = tracks.map((track) => track.title).join(" and ");

        parts.push(`${first} is learning ${titles}.`);
    }

    if (invite.state === "valid") {
        parts.push("Accept to start your own tracks and share what you learn as kukis.");

        if (invite.expires_at) {
            parts.push(`Single-use invite, expires on ${expiry(invite.expires_at)}.`);
        }
    } else {
        parts.push("This invite can no longer be used, but kukijar is open to read.");
    }

    let thumbnail;

    if (photo_url) {
        thumbnail = new URL(photo_url, url).href;
    }

    return metadata(`${name} invited you to post on kukijar`, parts.join(" "), url, {
        noindex: true,
        thumbnail,
    });
};

export default function Invite() {
    const { invite, me, tracks } = useLoaderData<typeof loader>();
    const first = invite.inviter?.name?.split(" ")[0];

    return (
        <AuthLayout className="invitation max-desktop:pb-7">
            <section className="flex w-full flex-col gap-6 rounded-sheet border border-line bg-card px-4.5 py-5.5 desktop:rounded-panel desktop:p-8">
                <Avatar person={invite.inviter} />
                <h1 className="-mt-2.5 text-center leading-title font-bold tracking-heading text-provider dark:text-content">
                    {invite.inviter?.name} invited you to learn and build in public on kukijar
                </h1>
                {!!tracks?.length && (
                    <p className="-mt-2.5 text-center text-sm leading-summary text-secondary">
                        {first} is working on{" "}
                        {tracks.map((track, index) => (
                            <span key={track.id}>
                                {index > 0 && " and "}
                                <TextLink
                                    className="font-semibold text-content"
                                    to={`/@${invite.inviter?.handle}/${track.slug}`}
                                >
                                    {track.title}
                                </TextLink>
                            </span>
                        ))}
                    </p>
                )}
                {invite.note && (
                    <blockquote className="rounded-tile bg-page px-4.5 py-4 font-serif text-lg leading-copy wrap-anywhere italic">
                        “{invite.note}”
                        <cite className="mt-2 block font-sans text-caption leading-ui text-secondary not-italic">
                            Note from {first}
                        </cite>
                    </blockquote>
                )}
                {invite.state === "valid" ? (
                    <InviteOffer invite={invite} me={me} />
                ) : (
                    <ClosedInvite state={invite.state} />
                )}
            </section>
            <TextLink
                className="text-sm leading-normal text-secondary underline-offset-2"
                to="/explore"
            >
                Not now, just let me read
            </TextLink>
        </AuthLayout>
    );
}
