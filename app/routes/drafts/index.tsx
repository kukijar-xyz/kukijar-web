import { metadata } from "@app/meta";
import { FilePenLine } from "lucide-react";
import { ProfileHeader } from "@components/profile-header";
import { useEffect, useState } from "react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "@api/client";
import { page } from "@api/forms.server";
import { api, requireViewer, result } from "@api/http.server";
import { ApiButton } from "@components/api-form";
import { EmptyState, Card, Heading, Row, Text, TextLink } from "@components/ui";
import { NEW_DRAFT } from "@editor/use-draft";
import { DraftRow } from "./components/draft-row";
import { localCopies } from "./utils/local-copies";

export const loader = ({ request }: LoaderFunctionArgs) =>
    page(async () => {
        const me = await requireViewer(request);

        return {
            me,
            profile: await result(
                api(request).GET("/api/v1/users/{handle}", {
                    params: { path: { handle: me.handle! } },
                }),
            ),
            drafts: await result(api(request).GET("/api/v1/drafts")),
        };
    });

export const meta = () => metadata("Drafts · kukijar");

export default function Drafts() {
    const { me, drafts, profile } = useLoaderData<typeof loader>();
    const [recovery, setRecovery] = useState<{ id: string; title: string }[]>([]);

    useEffect(() => {
        try {
            setRecovery(localCopies(me.id || me.handle!));
        } catch {
            /* Server drafts remain available when device storage is unavailable. */
        }
    }, [me]);

    const [deletedId, setDeletedId] = useState<string>();

    return (
        <div className="profile-page leading-ui text-content">
            <ProfileHeader profile={profile} tab="Drafts" />
            {recovery.length > 0 && (
                <Card>
                    <Heading level={2}>Unsaved on this device</Heading>
                    <Text>These drafts have changes that haven't reached the server yet.</Text>
                    {recovery.map((copy) => (
                        <TextLink
                            key={copy.id}
                            to={
                                copy.id === NEW_DRAFT
                                    ? "/write"
                                    : "/write?draft=" + encodeURIComponent(copy.id)
                            }
                        >
                            {copy.title}
                        </TextLink>
                    ))}
                </Card>
            )}
            {deletedId && (
                <Row>
                    <Text>Draft deleted</Text>
                    <ApiButton
                        action={() =>
                            client.POST("/api/v1/drafts/{id}/restore", {
                                params: { path: { id: deletedId } },
                            })
                        }
                        onSuccess={() => setDeletedId(undefined)}
                        pending="Restoring…"
                    >
                        Undo
                    </ApiButton>
                </Row>
            )}
            <div className="profile-library draft-list">
                {drafts.drafts?.map((draft) => (
                    <DraftRow key={draft.id} draft={draft} onDelete={setDeletedId} />
                ))}
            </div>
            {!drafts.drafts?.length && !recovery.length && (
                <EmptyState icon={FilePenLine} title="No drafts yet.">
                    <TextLink to="/write">Post a kuki</TextLink>
                </EmptyState>
            )}
        </div>
    );
}
