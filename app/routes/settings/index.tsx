import { metadata } from "../../meta";
import { providerLabel } from "../../components/providers";
import { useMutation } from "@tanstack/react-query";
import { ChevronLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLoaderData, useRevalidator, type LoaderFunctionArgs } from "react-router";
import { client, RequestError } from "../../api/client";
import { page } from "../../api/forms.server";
import { api, requireViewer, result } from "../../api/http.server";
import { Form } from "../../components/form";
import { Button, Card, Row, Stack, ErrorToast, Text, TextLink } from "../../components/ui";
import { AppearancePanel } from "./components/appearance-panel";
import { PhotoSection } from "./components/photo-section";
import { ProfileFields } from "./components/profile-fields";

export const loader = ({ request }: LoaderFunctionArgs) =>
    page(async () => ({
        me: await requireViewer(request),
        colors: await result(api(request).GET("/api/v1/colors")),
    }));

export const meta = () => metadata("Edit profile · kukijar");

export default function Settings() {
    const { me, colors } = useLoaderData<typeof loader>();
    const revalidator = useRevalidator();
    const [name, setName] = useState(me.name || "");
    const [bio, setBio] = useState(me.bio || "");
    const [color, setColor] = useState(me.color || "violet");
    const dirty = name !== me.name || bio !== me.bio || color !== me.color;
    const preview = { ...me, name, color };
    const form = useRef<HTMLFormElement>(null);

    const profile = useMutation({
        mutationFn: () => client.PATCH("/api/v1/me", { body: { display_name: name, bio, color } }),
        onSuccess: () => revalidator.revalidate(),
    });

    useEffect(() => {
        const error = profile.error;

        let field;

        if (error instanceof RequestError && error.field) {
            field = form.current?.elements.namedItem(error.field);
        } else {
            field = null;
        }

        if (field instanceof HTMLElement) {
            field.focus();
        }
    }, [profile.error]);

    return (
        <Stack className="settings-page gap-5.5 desktop:gap-5">
            <header className="sticky top-0 z-10 -mx-4 -mb-0.5 flex h-14.25 items-center gap-1 border-b border-line bg-subtle px-2 desktop:hidden">
                <TextLink
                    className="flex size-11 items-center justify-center rounded-full"
                    to={"/@" + me.handle}
                    aria-label="Back to your profile"
                >
                    <ChevronLeft size={22} />
                </TextLink>
                <h1 className="flex-1 text-subtitle font-bold">Edit profile</h1>
                <Button
                    type="submit"
                    form="profile-form"
                    className="mr-1 h-9 min-h-9 min-w-16 rounded-input px-3.5 text-label leading-5 disabled:bg-line disabled:text-secondary disabled:opacity-100"
                    disabled={!dirty || !name.trim() || profile.isPending}
                    variant="primary"
                >
                    {profile.isPending ? "Saving…" : "Save"}
                </Button>
            </header>
            <div className="hidden flex-wrap items-end justify-between gap-3 desktop:flex">
                <div className="flex flex-col gap-1.5">
                    <h1 className="text-3xl leading-ui font-bold tracking-heading">Edit profile</h1>
                    <Text className="text-label leading-ui text-secondary">
                        This is how people see you next to your kukis and tracks.
                    </Text>
                </div>
                <TextLink
                    className="text-sm leading-excerpt font-medium underline-offset-2"
                    to={"/@" + me.handle}
                >
                    View your profile
                </TextLink>
            </div>
            <Card className="p-0 max-desktop:flex max-desktop:flex-col max-desktop:gap-5 max-desktop:rounded-none max-desktop:border-0 max-desktop:bg-transparent">
                <PhotoSection me={me} preview={preview} />
                <form
                    id="profile-form"
                    ref={form}
                    className="profile-form"
                    aria-busy={profile.isPending}
                    onSubmit={(event) => {
                        event.preventDefault();

                        if (!profile.isPending) {
                            profile.mutate();
                        }
                    }}
                >
                    <fieldset disabled={profile.isPending} className="min-w-0">
                        <ProfileFields
                            me={me}
                            colors={colors.colors ?? []}
                            preview={preview}
                            name={name}
                            setName={setName}
                            bio={bio}
                            setBio={setBio}
                            color={color}
                            setColor={setColor}
                        />
                        <div className="profile-save hidden flex-wrap items-center gap-3 border-t border-line-soft px-6 py-4 desktop:flex">
                            <Text className="text-sm leading-excerpt text-secondary">
                                {dirty ? "You have unsaved changes" : ""}
                            </Text>
                            <Row className="ml-auto gap-2">
                                {dirty && (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => {
                                            setName(me.name || "");
                                            setBio(me.bio || "");
                                            setColor(me.color || "violet");
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                )}
                                <Button
                                    type="submit"
                                    variant="primary"
                                    disabled={!dirty || !name.trim() || profile.isPending}
                                >
                                    {profile.isPending ? "Saving…" : "Save changes"}
                                </Button>
                            </Row>
                        </div>
                    </fieldset>
                    {profile.error && (
                        <ErrorToast key={profile.submittedAt} title="Couldn’t save your profile">
                            {profile.error.message}
                        </ErrorToast>
                    )}
                </form>
            </Card>
            <AppearancePanel me={me} />
            <Row className="justify-between px-1 pt-1 max-desktop:flex-col max-desktop:items-stretch max-desktop:gap-2">
                <Text className="text-caption text-secondary max-desktop:text-center desktop:text-sm desktop:leading-excerpt">
                    Signed in with {providerLabel(me.provider)}
                </Text>
                <Form method="post" action="/logout" pending="Signing out…" reloadDocument>
                    <Button
                        className="text-action max-desktop:h-12 max-desktop:w-full max-desktop:rounded-xl max-desktop:border-ink max-desktop:text-label max-desktop:leading-5"
                        type="submit"
                    >
                        Sign out
                    </Button>
                </Form>
            </Row>
        </Stack>
    );
}
