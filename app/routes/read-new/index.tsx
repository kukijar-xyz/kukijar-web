import { capture } from "../../analytics";
import { metadata } from "../../meta";
import { useQuery } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { useState, useEffect } from "react";
import { Link, useLoaderData, useNavigate, type LoaderFunctionArgs } from "react-router";
import type { Book } from "../../api/books.server";
import { fetchJSON } from "../../api/client";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { ApiForm } from "../../components/api-form";
import { ChapterFields, type ChapterInput } from "../../components/chapter-fields";
import { Topics } from "../../components/topics";
import { Button, Field, Input, LinkButton } from "../../components/ui";
import { createRead } from "./api/create-read";
import { CoverField } from "./components/cover-field";
import { HostClosed } from "./components/host-closed";
import { IsbnField } from "./components/isbn-field";
import { QuestionField } from "./components/question-field";
import { ScheduleFields } from "./components/schedule-fields";

export const loader = ({ request }: LoaderFunctionArgs) =>
    page(async () => {
        await requireViewer(request);

        const [host, topics] = await Promise.all([
            result(api(request).GET("/api/v1/me/hosting")),
            result(api(request).GET("/api/v1/topics")),
        ]);

        return { host, topics: topics.topics };
    });

export const meta = () => metadata("Start a book club · kukijar");

export default function NewRead() {
    const { host, topics } = useLoaderData<typeof loader>();
    const navigate = useNavigate();
    const [isbn, setIsbn] = useState("");
    const [title, setTitle] = useState("");
    const [authors, setAuthors] = useState("");
    const [selected, setSelected] = useState<string[]>([]);
    const [cover, setCover] = useState("");
    const [chapters, setChapters] = useState<ChapterInput[]>([{ id: "first", title: "" }]);
    const [start, setStart] = useState("");
    const [pace, setPace] = useState(7);
    const number = isbn.replace(/[ -]/g, "");

    const lookup = useQuery({
        queryKey: ["book", number],
        enabled: false,
        retry: false,
        queryFn: ({ signal }) =>
            fetchJSON<Book>("/books/" + encodeURIComponent(number), { signal }),
    });

    async function findBook() {
        const { data, error } = await lookup.refetch();

        if (!data || error) {
            return;
        }

        setTitle((current) => current || data.title || "");
        setAuthors((current) => current || data.authors || "");

        if (data.chapters?.length) {
            const found = data.chapters
                .slice(0, 40)
                .map((title, index) => ({ id: String(index), title }));

            setChapters((current) => {
                if (current.some((chapter) => chapter.title.trim())) {
                    return current;
                }

                return found;
            });
        }
    }

    useEffect(
        () => () => {
            if (cover) {
                URL.revokeObjectURL(cover);
            }
        },
        [cover],
    );

    const image = cover || lookup.data?.cover_url;
    const count = chapters.length;

    return (
        <ApiForm
            className="new-read"
            refresh={false}
            submit={(form) => createRead(form, !!cover, lookup.data)}
            onSuccess={({ data }) => {
                capture("read_started", {
                    club_id: data?.id,
                    club_slug: data?.slug,
                    chapters: data?.chapters,
                    pace_days: data?.pace_days,
                });

                return navigate("/reads/" + data!.slug);
            }}
        >
            <header className="max-desktop:sticky max-desktop:top-0 max-desktop:z-2 max-desktop:-mx-4 max-desktop:mb-2 max-desktop:flex max-desktop:min-h-16.25 max-desktop:items-center max-desktop:gap-1 max-desktop:border-b max-desktop:border-line max-desktop:bg-subtle max-desktop:px-2 max-desktop:py-2.5">
                <Link
                    className="flex size-11 items-center justify-center desktop:hidden"
                    to="/reads"
                    aria-label="Cancel"
                >
                    <X size={20} />
                </Link>
                <h1 className="text-base leading-ui font-semibold tracking-tight desktop:text-title desktop:font-bold desktop:text-ink">
                    Start a read
                </h1>
                {host.may_host && (
                    <Button
                        className="ml-auto min-h-9 desktop:hidden"
                        variant="primary"
                        type="submit"
                    >
                        Start
                    </Button>
                )}
            </header>
            <p className="-mt-2.5 text-body">
                <span className="max-desktop:hidden">Pick a book and a pace. </span>
                People ask to join and you approve them. Each member gets a track with the chapters
                as its roadmap and posts kukis chapter by chapter.
            </p>
            {host.may_host ? (
                <>
                    <p className="flex gap-2 text-caption text-success">
                        <Check className="mt-0.5 flex-none" size={15} />
                        You can host. Up to {host.cap} members, you included.
                    </p>
                    <section className="grid grid-cols-1 gap-4 desktop:gap-4.5 desktop:rounded-card desktop:border desktop:border-line desktop:bg-card desktop:px-6 desktop:pt-5 desktop:pb-4">
                        <IsbnField
                            isbn={isbn}
                            number={number}
                            lookup={lookup}
                            onChange={setIsbn}
                            onFind={findBook}
                        />
                        <CoverField title={title} image={image} cover={cover} setCover={setCover} />
                        <Field id="title" label="Title">
                            <Input
                                id="title"
                                name="title"
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                required
                                maxLength={200}
                            />
                        </Field>
                        <Field id="authors" label="Authors">
                            <Input
                                id="authors"
                                name="authors"
                                value={authors}
                                onChange={(event) => setAuthors(event.target.value)}
                                maxLength={200}
                            />
                        </Field>
                        <div>
                            <h2 className="mb-1.5">Chapters</h2>
                            <ChapterFields chapters={chapters} setChapters={setChapters} />
                            <p>
                                Titles only, in the book’s order. Each member’s track gets these
                                chapters as its roadmap steps. You can rename a chapter later, and
                                add or move one before it opens.
                            </p>
                        </div>
                        <ScheduleFields
                            start={start}
                            setStart={setStart}
                            pace={pace}
                            setPace={setPace}
                            count={count}
                        />
                        <QuestionField />
                        <Topics
                            selected={selected}
                            setSelected={setSelected}
                            topics={topics}
                            help="Club kukis show in these topics, in feeds and in search."
                        />
                        <Field
                            id="track"
                            label="Your track name"
                            help="You read too. Your kukis go on this track, like every member’s."
                        >
                            <Input id="track" name="track_name" required maxLength={80} />
                        </Field>
                        <footer className="chapter-buttons max-desktop:hidden!">
                            <LinkButton to="/reads">Cancel</LinkButton>
                            <Button variant="primary" type="submit">
                                Start the read
                            </Button>
                        </footer>
                    </section>
                </>
            ) : (
                <HostClosed reason={host.reason} />
            )}
        </ApiForm>
    );
}
