import { capture } from "../../analytics";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { SlidersHorizontal, Bell } from "lucide-react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { EmptyState, Button, Dialog, ErrorToast, TextLink } from "../../components/ui";
import { metadata } from "../../meta";
import { fetchOlder, saveSettings } from "./api/notifications";
import { NoticeGroup } from "./components/notice-group";
import { SettingsPanel } from "./components/settings-panel";
import { ShowOlder } from "./components/show-older";
import { withExcerpts, type Notice } from "./utils/excerpts";

export const loader = ({ request }: LoaderFunctionArgs) =>
    page(async () => {
        await requireViewer(request);

        const data = await result(api(request).GET("/api/v1/notifications"));

        return { ...data, items: withExcerpts(data.items) };
    });

export const meta = () =>
    metadata("Notifications · kukijar", "Reactions, follows and invites. Grouped, never counted.");

const footerNote = "text-center text-xs leading-ui text-muted desktop:text-caption";

export default function Notifications() {
    const data = useLoaderData<typeof loader>();
    const [open, setOpen] = useState(false);
    const graduation = data.items?.find((item) => item.new && item.kind === "probation_ended");

    useEffect(() => {
        if (!graduation) {
            return;
        }

        let timestamp;

        if (graduation.at && Number.isFinite(Date.parse(graduation.at))) {
            timestamp = new Date(graduation.at);
        }

        capture("probation_ended", { $set: { probation: false } }, timestamp);
    }, [graduation?.id, graduation?.at, !!graduation]);

    const [older, setOlder] = useState<{
        items: Notice[];
        next?: string;
        first?: string;
    }>({ items: [], next: data.next });

    const loadOlder = useMutation({
        mutationFn: fetchOlder,
        onSuccess: (data) => {
            const items = withExcerpts(data.items);

            setOlder((previous) => ({
                items: [...previous.items, ...items],
                next: data.next,
                first: items[0]?.id,
            }));
        },
    });

    const all = [...(data.items ?? []), ...older.items];

    const [saved, setSaved] = useState(data.settings);

    const save = useMutation({
        mutationFn: saveSettings,
        onSuccess: setSaved,
    });

    const settingsPanel = {
        saved,
        pending: save.isPending ? save.variables : undefined,
        onSave: save.mutate,
    };

    return (
        <div className="notifications-page grid grid-cols-1 gap-4.5 leading-ui desktop:gap-5">
            {save.error && (
                <ErrorToast key={save.submittedAt} title="Couldn’t save notification settings">
                    {save.error.message}
                </ErrorToast>
            )}
            {!saved && <ErrorToast title="Notification settings are unavailable." />}
            <header className="max-desktop:-mx-3 max-desktop:-mt-3 max-desktop:flex max-desktop:h-16.25 max-desktop:items-center max-desktop:justify-between max-desktop:border-b max-desktop:border-line max-desktop:bg-subtle max-desktop:pr-2 max-desktop:pl-4">
                <h1 className="text-xl leading-ui font-bold tracking-heading text-ink desktop:text-title desktop:text-content">
                    Notifications
                </h1>
                <p className="mt-1 hidden text-label text-secondary desktop:block">
                    Reactions, follows and invites. Grouped, never counted.
                </p>
                <Dialog
                    sheet
                    open={open}
                    onOpenChange={setOpen}
                    title="Notification settings"
                    trigger={
                        <Button
                            variant="ghost"
                            size="icon"
                            className="flex desktop:hidden"
                            aria-label="Notification settings"
                        >
                            <SlidersHorizontal size={18} />
                        </Button>
                    }
                >
                    <SettingsPanel {...settingsPanel} />
                    <p className="mt-2.5 mb-4 text-caption leading-copy text-secondary">
                        No emails or push for now. New kukis are in your feed, not here.
                    </p>
                    <Button
                        variant="primary"
                        className="h-12 w-full rounded-xl text-label leading-ui"
                        disabled={save.isPending}
                        onClick={() => setOpen(false)}
                    >
                        Done
                    </Button>
                </Dialog>
            </header>
            {[true, false].map((isNew) => {
                const items = all.filter((item) => !!item.new === isNew);

                if (!items.length) {
                    return null;
                }

                return (
                    <NoticeGroup
                        key={String(isNew)}
                        isNew={isNew}
                        items={items}
                        firstLoaded={older.first}
                    >
                        {(!isNew || all.every((item) => item.new)) && (
                            <ShowOlder
                                next={older.next}
                                pending={loadOlder.isPending}
                                failed={loadOlder.isError}
                                onLoad={() => loadOlder.mutate(older.next!)}
                            />
                        )}
                    </NoticeGroup>
                );
            })}
            {!data.items?.length && <EmptyState icon={Bell} title="No notifications yet." />}
            {all.some((item) => item.kind === "trust_level") && (
                <p className={footerNote}>
                    Only you see your trust level.
                    <span className="max-desktop:hidden"> It never shows as a number.</span>
                </p>
            )}
            <p className={footerNote}>Notifications older than 90 days are cleared.</p>
            <aside className="max-desktop:hidden" aria-label="Notification settings">
                <SettingsPanel {...settingsPanel} />
                <footer className="mx-1 mt-4 grid gap-2 text-caption leading-normal text-secondary">
                    <p>
                        No emails and no push for now. Everything waits here, and the dot on the
                        bell clears when you open this page.
                    </p>
                    <p>
                        New kukis from tracks you follow are in your{" "}
                        <TextLink className="text-content hover:text-content" to="/">
                            feed
                        </TextLink>
                        , not here.
                    </p>
                </footer>
            </aside>
        </div>
    );
}
