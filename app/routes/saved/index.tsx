import { capture } from "../../analytics";
import { authorProperties } from "../../api/event-context";
import { metadata } from "../../meta";
import { Bookmark } from "lucide-react";
import { useState } from "react";
import { ApiButton } from "../../components/api-form";
import { client } from "../../api/client";
import { DomUtils, parseDocument } from "htmlparser2";
import type { PostCardData } from "../../api/types";
import { ProfileHeader } from "../../components/profile-header";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { Pagination } from "../../components/pagination";
import { EmptyState } from "../../components/ui";
import { SavedRow } from "./components/saved-row";

export const loader = ({ request }: LoaderFunctionArgs) =>
    page(async () => {
        const me = await requireViewer(request);

        const [profile, saved] = await Promise.all([
            result(
                api(request).GET("/api/v1/users/{handle}", {
                    params: { path: { handle: me.handle! } },
                }),
            ),
            result(
                api(request).GET("/api/v1/me/saved", {
                    params: {
                        query: {
                            cursor: new URL(request.url).searchParams.get("cursor") || undefined,
                        },
                    },
                }),
            ),
        ]);

        return {
            profile,
            next: saved.next,
            items: saved.items?.map(({ html, ...post }: PostCardData) => ({
                ...post,
                excerpt: DomUtils.innerText(parseDocument(html || "").children).trim(),
            })),
        };
    });

export const meta = () => metadata("Saved · kukijar");

export default function Saved() {
    const { profile, items, next } = useLoaderData<typeof loader>();
    const [removed, setRemoved] = useState<Pick<PostCardData, "id" | "author">>();

    return (
        <div className="profile-page leading-ui text-content">
            <ProfileHeader profile={profile} tab="Saved" />
            {removed && (
                <div role="status">
                    Removed from saved{" "}
                    <ApiButton
                        action={() =>
                            client.PUT("/api/v1/posts/{id}/save", {
                                params: { path: { id: removed.id! } },
                            })
                        }
                        pending="Restoring…"
                        onSuccess={() => {
                            capture("kuki_saved", {
                                kuki_id: removed.id,
                                ...authorProperties(removed.author),
                            });

                            setRemoved(undefined);
                        }}
                    >
                        Undo
                    </ApiButton>
                </div>
            )}
            <div className="profile-library saved-list">
                {items?.map((post) => (
                    <SavedRow key={post.id} post={post} onRemove={setRemoved} />
                ))}
            </div>
            {!items?.length && <EmptyState icon={Bookmark} title="No saved kukis yet." />}
            <Pagination next={next} />
        </div>
    );
}
