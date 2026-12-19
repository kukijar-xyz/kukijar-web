import { metadata } from "../../meta";
import { Host } from "../../components/host";
import { useState } from "react";
import { useLoaderData, useNavigate, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { ApiForm } from "../../components/api-form";
import { ChapterFields, dayOfRead, type ChapterInput } from "../../components/chapter-fields";
import { Button } from "../../components/ui";
import { saveChapters } from "./api/save-chapters";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
    page(async () => {
        await requireViewer(request);

        const read = await result(
            api(request).GET("/api/v1/reads/{slug}", {
                params: { path: { slug: params.slug! } },
            }),
        );

        if (read.state !== "host") {
            throw new Response("Not allowed", { status: 403 });
        }

        return read;
    });

export const meta = () => metadata("Edit chapters · kukijar");

export default function ChaptersEdit() {
    const read = useLoaderData<typeof loader>();
    const navigate = useNavigate();

    const original =
        read.chapter_list?.map((chapter) => ({
            id: chapter.id!,
            title: chapter.title || "",
            open: !!chapter.open,
        })) || [];

    const [chapters, setChapters] = useState<ChapterInput[]>(original);

    return (
        <Host read={read}>
            <div className="host-list">
                <p>
                    <span className="desktop:hidden">
                        Rename a chapter any time. Add, move or delete one until it opens.
                    </span>
                    <span className="hidden desktop:inline">
                        Rename a chapter any time. The new name shows on every member’s track. Add,
                        move or delete a chapter until it opens.
                    </span>
                </p>
                <ApiForm
                    submit={() => saveChapters(read.slug!, chapters)}
                    refresh={false}
                    onSuccess={() => navigate("/reads/" + read.slug)}
                >
                    <ChapterFields
                        chapters={chapters}
                        setChapters={setChapters}
                        start={read.starts_on}
                        pace={read.pace_days}
                    />
                    {read.starts_on && read.pace_days && (
                        <p className="chapter-dates">
                            Chapter {chapters.length} opens{" "}
                            {dayOfRead(read.starts_on, (chapters.length - 1) * read.pace_days)}. The
                            read ends {dayOfRead(read.starts_on, chapters.length * read.pace_days)}.{" "}
                            <span className="hidden desktop:inline">
                                {" "}
                                New chapters go at the end, and the dates move with the order.
                            </span>
                        </p>
                    )}
                    <footer className="chapter-buttons">
                        <Button type="button" onClick={() => setChapters(original)}>
                            Discard<span className="hidden desktop:inline">changes</span>
                        </Button>
                        <Button type="submit" variant="primary">
                            Save chapters
                        </Button>
                    </footer>
                </ApiForm>
            </div>
        </Host>
    );
}
