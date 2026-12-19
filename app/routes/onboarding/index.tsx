import { capture } from "../../analytics";
import { metadata } from "../../meta";
import { providerLabel } from "../../components/providers";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { redirect, useLoaderData, useNavigate, type LoaderFunctionArgs } from "react-router";
import { client } from "../../api/client";
import { api, ApiError, cookie, result, safeNext } from "../../api/http.server";
import { reportServerError } from "../../analytics.server";
import { ApiForm } from "../../components/api-form";
import { ColorSwatches } from "../../components/color-swatches";
import { AuthLayout } from "../../components/auth-layout";
import { Avatar, Button, Field, Input } from "../../components/ui";
import { HandleFeedback } from "./components/handle-feedback";

export async function loader({ request }: LoaderFunctionArgs) {
    if (!cookie(request, "kk_at")) {
        throw redirect("/login");
    }

    const backend = api(request);

    const [me, palette] = await Promise.all([
        backend.GET("/api/v1/me"),
        result(backend.GET("/api/v1/colors")),
    ]);

    if (me.response.status === 401) {
        throw redirect("/login");
    }

    if (
        me.error &&
        (me.response.status !== 403 || me.error.error?.code !== "onboarding_required")
    ) {
        if (me.response.status >= 500) {
            reportServerError(
                new ApiError(me.response.status, me.error.error?.message || ""),
                request,
            );
        }

        throw new Response(me.error.error?.message, { status: me.response.status });
    }

    let name = me.data?.name ?? "";
    let provider = me.data?.provider;

    if (me.error && "provider" in me.error) {
        provider = me.error.provider;
        name = me.error.suggested_name ?? "";
    }

    return {
        next: safeNext(new URL(request.url).searchParams.get("next")),
        colors: palette.colors ?? [],
        name,
        provider,
    };
}

export const meta = () => metadata("Set up your profile · kukijar");

export default function Onboarding() {
    const { next, colors, name: initialName, provider } = useLoaderData<typeof loader>();
    const navigate = useNavigate();
    const [name, setName] = useState(initialName);
    const [color, setColor] = useState(colors[0] ?? "");
    const [handle, setHandle] = useState("");
    const [checked, setChecked] = useState("");

    useEffect(() => {
        const timer = setTimeout(() => setChecked(handle), 250);

        return () => clearTimeout(timer);
    }, [handle]);

    const valid = /^[a-z0-9_]{3,20}$/.test(handle);

    const check = useQuery({
        queryKey: ["handle", checked],
        enabled: valid && checked === handle,
        retry: false,
        queryFn: async ({ signal }) =>
            (
                await client.GET("/api/v1/handles/{handle}", {
                    params: { path: { handle: checked } },
                    signal,
                })
            ).data!,
    });

    const checking = valid && (checked !== handle || check.isFetching);
    const unavailable = valid && !checking && check.data?.available === false;

    const providerName = providerLabel(provider);

    return (
        <AuthLayout className="onboarding px-3">
            <ApiForm
                className="w-full max-w-onboarding rounded-panel border border-line bg-card px-4.5 py-5.5 desktop:p-8"
                refresh={false}
                submit={() =>
                    client.POST("/api/v1/me", {
                        body: { handle, display_name: name.trim(), color },
                    })
                }
                onSuccess={({ data, response }) => {
                    if (response.status === 201 && data?.id) {
                        capture("signed_up", {
                            distinct_id: data.id,
                            provider: data.provider,
                            $set: { handle: data.handle },
                        });
                    }

                    return navigate(next, { replace: true });
                }}
            >
                <header>
                    {providerName && (
                        <p className="text-caption font-semibold text-secondary">
                            Signed in with {providerName}
                        </p>
                    )}
                    <h1 className="mt-1.5 text-dialog font-bold tracking-heading text-provider desktop:text-display dark:text-content">
                        Welcome! How should people see you?
                    </h1>
                </header>
                <div className="identity-preview flex items-center gap-3 rounded-tile bg-page p-3 desktop:gap-3.5 desktop:p-3.5">
                    <Avatar
                        person={{ name: name.trim(), handle, color }}
                        initialsColor="var(--color-white)"
                    />
                    <div className="min-w-0 wrap-anywhere">
                        <strong className="font-semibold text-provider">
                            {name.trim() || "Your name"}
                        </strong>
                        <p className="text-sm leading-copy text-secondary">@{handle || "handle"}</p>
                    </div>
                    <small className="ml-auto text-xs leading-ui text-muted">Preview</small>
                </div>
                <Field id="name" label="Name">
                    <Input
                        id="name"
                        className="flex h-12 items-center rounded-xl px-3.5 py-0"
                        name="display_name"
                        autoComplete="name"
                        value={name}
                        onChange={(event) => setName(event.target.value)}
                        required
                        maxLength={50}
                    />
                </Field>
                <div>
                    <label htmlFor="handle">Handle</label>
                    <div className="mt-2 flex h-12 items-center rounded-xl border border-line-strong px-3.5 text-secondary has-aria-invalid:border-danger">
                        @
                        <input
                            id="handle"
                            className="h-full min-w-0 flex-1 text-content"
                            name="handle"
                            value={handle}
                            onChange={(event) =>
                                setHandle(event.target.value.replace(/^@/, "").toLowerCase())
                            }
                            autoCapitalize="none"
                            autoComplete="username"
                            spellCheck={false}
                            aria-describedby="handle-feedback"
                            aria-invalid={unavailable || (!!handle && !valid)}
                            required
                            maxLength={20}
                        />
                    </div>
                    <p
                        className="mt-2 text-caption leading-help text-success empty:mt-0"
                        id="handle-feedback"
                        role="status"
                    >
                        <HandleFeedback
                            handle={handle}
                            checked={checked}
                            valid={valid}
                            checking={checking}
                            unavailable={unavailable}
                            check={check}
                        />
                    </p>
                </div>
                <fieldset>
                    <legend className="mb-2.5 text-sm leading-ui font-semibold text-provider">
                        Your color <span>· shown on your avatar and share cards</span>
                    </legend>
                    <ColorSwatches colors={colors} color={color} setColor={setColor} />
                    <div className="text-caption leading-copy text-secondary max-desktop:flex max-desktop:items-center max-desktop:justify-between desktop:text-sm desktop:leading-copy">
                        <span className="first-letter:uppercase desktop:hidden">
                            {color} · on your avatar and share cards
                        </span>
                        {colors.length > 1 && (
                            <button
                                className="min-h-11 px-1 py-2 text-sm leading-copy font-medium text-action underline desktop:min-h-0 desktop:px-3"
                                type="button"
                                onClick={() => {
                                    const others = colors.filter((swatch) => swatch !== color);

                                    setColor(others[Math.floor(Math.random() * others.length)]);
                                }}
                            >
                                Shuffle
                            </button>
                        )}
                    </div>
                </fieldset>
                <Button
                    className="min-h-12 rounded-xl text-label leading-5 disabled:bg-line disabled:text-secondary disabled:opacity-100 desktop:min-h-12"
                    variant="primary"
                    type="submit"
                    disabled={
                        !name.trim() ||
                        !valid ||
                        checking ||
                        check.isError ||
                        !check.data?.available
                    }
                >
                    Continue to your feed
                </Button>
            </ApiForm>
            <p className="w-full max-w-onboarding text-center text-sm leading-copy text-secondary max-desktop:px-4">
                You can read, follow, react, save and post right away. On probation, your kukis
                reach only your followers at first.
            </p>
        </AuthLayout>
    );
}
