import { capture } from "../../analytics";
import { metadata } from "../../meta";
import { Topics } from "../../components/topics";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, LockKeyhole } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLoaderData, useNavigate, type LoaderFunctionArgs } from "react-router";
import { client } from "../../api/client";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { Activity } from "../../components/activity";
import { RailSearch } from "../../components/shell/rail-search";
import { ApiForm } from "../../components/api-form";
import { Button, Card, Field, Avatar, Input, Stack, Textarea } from "../../components/ui";
import { saveTrack } from "./api/save-track";
import { LinkHelp } from "./components/link-help";
import { linkFromTitle } from "./utils/link-from-title";

export const loader = ({ request, params }: LoaderFunctionArgs) =>
    page(async () => {
        const me = await requireViewer(request);

        const profile = await result(
            api(request).GET("/api/v1/users/{handle}", {
                params: { path: { handle: me.handle! } },
            }),
        );

        let track;

        if (params.id) {
            track = profile.tracks?.find((profileTrack) => profileTrack.id === params.id);
        } else {
            track = null;
        }

        if (params.id && !track) {
            throw new Response("Not found", { status: 404 });
        }

        return {
            me,
            track,
            topics: await result(api(request).GET("/api/v1/topics")),
        };
    });

export function meta({ params }: { params: { id?: string } }) {
    if (params.id) {
        return metadata("Edit track · kukijar");
    }

    return metadata("New track · kukijar");
}

export default function TrackForm() {
    const { me, track, topics } = useLoaderData<typeof loader>();
    const navigate = useNavigate();
    const [title, setTitle] = useState(track?.title || "");
    const [description, setDescription] = useState(track?.description || "");
    const [selected, setSelected] = useState(track?.topics || []);

    const [custom, setCustom] = useState<string>();
    const slug = track?.slug ?? custom ?? linkFromTitle(title);
    const [checked, setChecked] = useState("");

    useEffect(() => {
        if (track) {
            return;
        }

        const timer = setTimeout(() => setChecked(slug), 300);

        return () => clearTimeout(timer);
    }, [slug, track]);

    const valid = /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);

    const check = useQuery({
        queryKey: ["slug", me.handle, slug],
        enabled: !track && valid && checked === slug,
        retry: false,
        queryFn: async ({ signal }) =>
            (
                await client.GET("/api/v1/slugs/{slug}", {
                    params: { path: { slug } },
                    signal,
                })
            ).data,
    });

    const unavailable = check.data?.available === false;
    const checking = !track && valid && (slug !== checked || check.isFetching);

    const profile = "/@" + me.handle;
    const back = track ? profile + "/" + track.slug : profile;

    const fields = {
        title: title.trim(),
        description: description.trim(),
    };

    const disabled = !fields.title || (!track && (checking || unavailable || (!valid && !!slug)));
    const status = track?.status || "active";
    const recent = track?.recent_posts ?? 0;

    let availabilityClass = "";

    if (check.data?.available) {
        availabilityClass = "track-available";
    }

    const heading = track ? "Edit track" : "New track";

    return (
        <div className="track-editor full:contents">
            <ApiForm
                submit={(form) => saveTrack(form, fields, slug, track)}
                onSuccess={({ data }) => {
                    if (!track) {
                        capture("track_created", {
                            track_id: data?.id,
                            topics: data?.topics,
                        });
                    }

                    return navigate(profile + "/" + data!.slug);
                }}
            >
                <header className="max-desktop:sticky max-desktop:top-0 max-desktop:z-5 max-desktop:-mx-4 max-desktop:mb-4 max-desktop:flex max-desktop:h-14.25 max-desktop:items-center max-desktop:gap-1 max-desktop:border-b max-desktop:border-line max-desktop:bg-subtle max-desktop:px-2">
                    <Link
                        className="inline-flex min-h-8 items-center gap-0.5 text-sm leading-ui font-medium max-desktop:size-11 max-desktop:justify-center desktop:text-secondary"
                        to={back}
                        aria-label={track?.title || "Your profile"}
                    >
                        <ChevronLeft size={20} />
                        <span className="max-desktop:hidden">{track?.title || "Your profile"}</span>
                    </Link>
                    <h1 className="flex-1 text-subtitle font-bold desktop:mt-5 desktop:mb-1.5 desktop:text-3xl desktop:leading-ui desktop:tracking-heading">
                        {heading}
                    </h1>
                    <Button
                        className="mr-1 flex min-h-9 min-w-18 rounded-input px-3.5 text-label leading-ui desktop:hidden"
                        variant="primary"
                        type="submit"
                        disabled={disabled}
                    >
                        {track ? "Save" : "Create"}
                    </Button>
                </header>
                <p className="mb-4 text-sm leading-normal text-secondary desktop:mb-5 desktop:text-label">
                    <span className="hidden desktop:inline">
                        {track
                            ? "Change the name, description or topics. Its kukis and followers stay as they are, and followers aren’t notified."
                            : "A track is one thing you’re learning or building. Every kuki you post goes in a track, and readers can follow just this one."}
                    </span>
                    <span className="desktop:hidden">
                        {track
                            ? "Its kukis and followers stay as they are. Followers aren’t notified."
                            : "One thing you’re learning or building. Every kuki goes in a track, and readers can follow just this one."}
                    </span>
                </p>
                <div className="track-fields flex flex-col gap-5 rounded-card border border-line bg-card p-4 desktop:gap-6.5 desktop:rounded-b-none desktop:border-b-line-soft desktop:p-6">
                    <Field
                        id="title"
                        label="What are you learning or building?"
                        help={
                            track
                                ? "Up to 80 characters."
                                : "Up to 80 characters. You can rename it later."
                        }
                    >
                        <Input
                            id="title"
                            className="h-12 text-base leading-ui font-medium desktop:text-subtitle"
                            name="title"
                            required
                            maxLength={80}
                            value={title}
                            aria-describedby="title-help"
                            placeholder="e.g. Learning Ottoman Turkish script"
                            onChange={(event) => setTitle(event.target.value)}
                        />
                    </Field>
                    <Field
                        id="slug"
                        label="Link"
                        help={
                            <span aria-live="polite" className={availabilityClass}>
                                <LinkHelp
                                    editing={!!track}
                                    slug={slug}
                                    checked={checked}
                                    valid={valid}
                                    checking={checking}
                                    unavailable={unavailable}
                                    check={check}
                                />
                            </span>
                        }
                    >
                        <div className="track-slug flex h-12 items-center font-mono text-caption leading-ui font-medium text-secondary desktop:text-sm desktop:leading-ui">
                            <span>
                                <span className="hidden desktop:inline">kukijar/</span>@{me.handle}/
                            </span>
                            <Input
                                id="slug"
                                name="slug"
                                readOnly={!!track}
                                spellCheck={false}
                                autoCapitalize="none"
                                maxLength={60}
                                aria-describedby="slug-help"
                                aria-invalid={unavailable || (!valid && !!slug)}
                                value={slug}
                                onChange={(event) => setCustom(event.target.value)}
                            />
                            {track && <LockKeyhole size={14} aria-hidden="true" />}
                        </div>
                    </Field>
                    <Field
                        id="description"
                        label={
                            <>
                                Description <span>(optional)</span>
                            </>
                        }
                        help={
                            <span className="flex gap-3">
                                <span className="hidden desktop:inline">
                                    Shown under the title on your track and in Explore.
                                </span>
                                <span className="ml-auto">
                                    {Array.from(description).length}/200
                                </span>
                            </span>
                        }
                    >
                        <Textarea
                            name="description"
                            id="description"
                            rows={3}
                            maxLength={200}
                            value={description}
                            onChange={(event) => setDescription(event.target.value)}
                            aria-describedby="description-help"
                            placeholder="What you’re after, and how you’ll show the work."
                        />
                    </Field>
                    <Topics selected={selected} setSelected={setSelected} topics={topics.topics} />
                    <p className="track-state-help">
                        <span>
                            {track ? "Status: " : "Starts as "}
                            <strong className="font-semibold text-body capitalize">{status}</strong>
                            .{" "}
                            {track
                                ? "Change it from the track page."
                                : "Pause or complete it later from the track page."}
                        </span>
                    </p>
                </div>
                <footer className="hidden items-center justify-end gap-2 rounded-b-card border border-t-0 border-line bg-card px-6 py-4 desktop:flex">
                    <Link className="px-4 text-label font-semibold text-body" to={back}>
                        Cancel
                    </Link>
                    <Button
                        className="h-11 rounded-xl px-5 text-label leading-ui"
                        type="submit"
                        variant="primary"
                        disabled={disabled}
                    >
                        {track ? "Save changes" : "Create track"}
                    </Button>
                </footer>
            </ApiForm>
            <aside
                className="hidden min-w-0 flex-col gap-4 full:flex"
                aria-label="Preview and tips"
            >
                <RailSearch />
                <Stack className="gap-2.5">
                    <h2 className="rail-label">Preview on your profile</h2>
                    <Card className="track-preview flex flex-col gap-2.5 p-4.5 pt-6 wrap-anywhere">
                        <div className="flex items-center gap-2 text-caption">
                            <Avatar person={me} size="small" />
                            <strong>{me.name}</strong>
                            <span className="track-status" data-status={status}>
                                {status}
                            </span>
                        </div>
                        <h3 className="text-subtitle leading-title font-bold tracking-book">
                            {title || "Your track name"}
                        </h3>
                        {!!selected.length && (
                            <div className="flex items-center gap-2 text-caption">
                                {selected.map((topic) => (
                                    <span
                                        className="truncate rounded-md bg-soft px-2 text-xs leading-6 font-semibold"
                                        title={topic}
                                        key={topic}
                                    >
                                        {topic}
                                    </span>
                                ))}
                            </div>
                        )}
                        {description && (
                            <p className="text-sm leading-normal text-body">{description}</p>
                        )}
                        <div className="flex items-center gap-2.25 border-t border-line-soft pt-1.5 text-xs leading-ui text-muted">
                            <Activity weeks={track?.activity?.weeks ?? Array(12).fill(false)} />
                            {recent > 0 && (
                                <span>
                                    {recent} {recent === 1 ? "kuki" : "kukis"} · 12 weeks
                                </span>
                            )}
                            {recent === 0 && <span>No kukis yet</span>}
                        </div>
                    </Card>
                </Stack>
                <Card className="flex flex-col gap-3 p-4.5 wrap-anywhere">
                    <h3 className="text-label leading-ui font-semibold">
                        {track ? "Before you change it" : "What makes a good track"}
                    </h3>
                    <ul className="grid list-disc gap-2 pl-4.5 text-sm leading-normal text-body">
                        {" "}
                        <li>
                            {track
                                ? "Keep it about the same subject. For a new subject or project, start a new track so followers can choose."
                                : "One thing you’re learning or building, named so a stranger knows what to expect."}
                        </li>
                        <li>
                            {track
                                ? "Renaming doesn’t move kukis or followers, and the link stays the same."
                                : "Separate tracks for separate subjects and projects. People follow tracks, not you, so they pick only what they care about."}
                        </li>
                        <li>
                            {track
                                ? "Topics only affect Explore, never anyone’s feed."
                                : "Every kuki goes in a track. Show the real work: code, a proof, a source, a mistake."}
                        </li>
                    </ul>{" "}
                </Card>
                <div className="rail-links gap-2.5">
                    <Link to="/rules">House rules</Link> · <Link to="/privacy">Privacy</Link>
                </div>
            </aside>
        </div>
    );
}
