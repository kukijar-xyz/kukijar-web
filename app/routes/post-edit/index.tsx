import { useMutation } from "@tanstack/react-query";
import { Layers } from "lucide-react";
import { useRef, useState } from "react";
import {
    useBlocker,
    useBeforeUnload,
    useLoaderData,
    useNavigate,
    type LoaderFunctionArgs,
} from "react-router";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { Button, Dialog, Heading, Stack, ErrorToast } from "../../components/ui";
import { ComposerFields, useUploading } from "../../editor/composer-fields";
import type { Content } from "../../editor/content";
import type { DraftSnapshot } from "../../editor/use-draft";
import { savePost } from "./api/save-post";

export const meta = () => [
    { title: "Edit kuki · kukijar" },
    { name: "robots", content: "noindex" },
];

export const loader = ({ request, params }: LoaderFunctionArgs) =>
    page(async () => {
        await requireViewer(request);
        const id = params.id!;

        const post = await result(
            api(request).GET("/api/v1/posts/{id}", { params: { path: { id } } }),
        );

        if (!post.own) {
            throw new Response("Only the author can edit this kuki.", {
                status: 403,
            });
        }

        if (!post.chunks?.length) {
            throw new Response("This kuki is unavailable.", { status: 404 });
        }

        const content: Content = {
            v: 1,
            title: post.title,
            step_id: post.step_id ?? "",
            chunks: post.chunks.map((chunk) => {
                if (!chunk.content) {
                    throw new Response("The original content is missing. Editing is unavailable.", {
                        status: 409,
                    });
                }

                return chunk.content;
            }),
        };

        return {
            id,
            images: post.image_urls,
            track: post.track,
            content,
            folded: post.folded,
        };
    });

export default function EditPost() {
    const data = useLoaderData<typeof loader>();

    return <PostEditor key={data.id} data={data} />;
}

function PostEditor({ data }: { data: Awaited<ReturnType<typeof loader>> }) {
    const [snapshot, setSnapshot] = useState<DraftSnapshot>({
        content: data.content,
        track_id: data.track?.id || null,
    });

    const uploading = useUploading(snapshot);
    const [images, setImages] = useState(data.images || {});
    const saved = useRef(false);
    const navigate = useNavigate();
    const path = "/p/" + data.id;
    const dirty = JSON.stringify(data.content) !== JSON.stringify(snapshot.content);

    const change = useMutation({
        retry: false,
        networkMode: "always",
        mutationFn: () => savePost(data.id, snapshot.content),
        onSuccess: async () => {
            saved.current = true;
            await navigate(path, { replace: true });
        },
    });

    const blocker = useBlocker(() => dirty && !saved.current);

    useBeforeUnload((event) => {
        if (dirty && !saved.current) {
            event.preventDefault();
        }
    });

    return (
        <Stack className="composer gap-3 desktop:gap-5">
            <Heading>Edit kuki</Heading>
            <section className="composer-card" aria-label="Your kuki" aria-busy={change.isPending}>
                <fieldset className="min-w-0" disabled={change.isPending}>
                    <div className="composer-track">
                        <Layers size={16} />
                        {data.track?.title}
                    </div>
                    <ComposerFields
                        images={images}
                        setImages={setImages}
                        snapshot={snapshot}
                        setSnapshot={setSnapshot}
                        busy={change.isPending}
                    />
                </fieldset>
                <div className="composer-footer">
                    <span className="hidden flex-1 text-caption text-muted desktop:block">
                        {data.folded ? "Saving will reopen this kuki." : "Editing a published kuki"}
                    </span>
                    <Button
                        variant="ghost"
                        disabled={change.isPending}
                        onClick={() => void navigate(path)}
                    >
                        Close
                    </Button>
                    <Button
                        variant="primary"
                        disabled={!dirty || uploading || change.isPending}
                        onClick={() => change.mutate()}
                    >
                        {change.isPending ? "Saving…" : "Save changes"}
                    </Button>
                </div>
            </section>
            {change.error && (
                <ErrorToast key={change.submittedAt} title="Couldn’t save your changes">
                    {change.error.message}
                </ErrorToast>
            )}
            <Dialog
                title="Discard your changes?"
                description="The published kuki will stay as it is."
                open={blocker.state === "blocked"}
                onOpenChange={(open) => {
                    if (!open) {
                        blocker.reset?.();
                    }
                }}
            >
                <Button onClick={() => blocker.reset?.()}>Continue editing</Button>
                <Button
                    variant="danger"
                    disabled={change.isPending}
                    onClick={() => blocker.proceed?.()}
                >
                    Discard changes
                </Button>
            </Dialog>
        </Stack>
    );
}
