import { Layers, ChevronLeft } from "lucide-react";
import { Link } from "react-router";
import { ProfileHeader } from "../../components/profile-header";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, appOrigin, result } from "../../api/http.server";
import { EmptyState } from "../../components/ui";
import { metadata } from "../../meta";
import { FollowAction } from "./components/follow-action";
import { ProfileTrack } from "./components/profile-track";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
    page(async () => {
        if (!params.handle?.startsWith("@")) {
            throw new Response("Not found", { status: 404 });
        }

        return {
            profile: await result(
                api(request).GET("/api/v1/users/{handle}", {
                    params: { path: { handle: params.handle.slice(1) } },
                }),
            ),
            url: appOrigin(request) + "/" + params.handle,
        };
    });

export const meta = ({ loaderData: data }: { loaderData?: Awaited<ReturnType<typeof loader>> }) => {
    if (!data) {
        return metadata("Profile · kukijar");
    }

    const { profile, url } = data;

    return metadata(
        `${profile.name} (@${profile.handle}) · kukijar`,
        profile.bio || profile.name + " is learning in public on kukijar.",
        url,
        { noindex: profile.indexable === false || !profile.tracks?.length },
    );
};

export default function Profile() {
    const { profile } = useLoaderData<typeof loader>();

    return (
        <div className="profile-page leading-ui text-content">
            {!profile.is_me && (
                <Link
                    className="profile-back -mt-0.5 mb-1 -ml-1 grid size-11 place-items-center desktop:hidden"
                    to="/"
                    aria-label="Back to feed"
                >
                    <ChevronLeft size={22} />
                </Link>
            )}
            <ProfileHeader profile={profile} tab={profile.is_me ? "Tracks" : undefined}>
                {!profile.is_me && <FollowAction profile={profile} />}
            </ProfileHeader>
            {!profile.is_me && (
                <div className="other-tracks">
                    <h2>Tracks</h2>Follow a whole person or just the tracks you care about
                </div>
            )}
            <div className="profile-tracks grid gap-2.5 desktop:gap-4">
                {!profile.tracks?.length && (
                    <EmptyState icon={Layers} title="No tracks here yet." />
                )}
                {profile.tracks?.map((track) => (
                    <ProfileTrack key={track.id} profile={profile} track={track} />
                ))}
            </div>
        </div>
    );
}
