import { providerLabel } from "../components/providers";
import { ErrorToast } from "../components/ui/error-toast";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  redirect,
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from "react-router";
import { client } from "../api/client";
import { api, cookie, result, safeNext } from "../api/http.server";
import { ApiForm } from "../components/api-form";
import { ColorSwatches } from "../components/color-swatches";
import { AuthLayout } from "../components/auth-layout";
import { Avatar, Button, Field, Input } from "../components/ui";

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
    (me.response.status !== 403 ||
      me.error.error?.code !== "onboarding_required")
  ) {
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

export default function Onboarding() {
  const {
    next,
    colors,
    name: initialName,
    provider,
  } = useLoaderData<typeof loader>();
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

  function renderHandleFeedback() {
    if (!handle || (!valid && checked !== handle)) {
      return null;
    }

    if (!valid) {
      return <ErrorToast>Use 3–20 letters, numbers or underscores.</ErrorToast>;
    }

    if (checking) {
      return "Checking…";
    }

    if (check.isError) {
      return (
        <>
          <ErrorToast key={check.errorUpdatedAt}>
            {check.error.message}
          </ErrorToast>
          <button type="button" onClick={() => void check.refetch()}>
            Retry
          </button>
        </>
      );
    }

    if (unavailable) {
      return (
        <ErrorToast>
          {check.data?.message || "That handle is taken."}
        </ErrorToast>
      );
    }

    if (check.data?.available) {
      return "✓ @" + handle + " is available";
    }

    return null;
  }

  return (
    <AuthLayout className="onboarding">
      <ApiForm
        refresh={false}
        pending="Creating profile…"
        submit={() =>
          client.POST("/api/v1/me", {
            body: { handle, display_name: name.trim(), color },
          })
        }
        onSuccess={() => navigate(next, { replace: true })}
      >
        <header>
          {providerName && <p>Signed in with {providerName}</p>}
          <h1 className="text-dialog font-bold tracking-heading text-provider desktop:text-display dark:text-content">
            Welcome! How should people see you?
          </h1>
        </header>
        <div className="identity-preview">
          <Avatar
            person={{ name: name.trim(), handle, color }}
            initialsColor="var(--color-white)"
          />
          <div>
            <strong>{name.trim() || "Your name"}</strong>
            <p>@{handle || "handle"}</p>
          </div>
          <small>Preview</small>
        </div>
        <Field id="name" label="Name">
          <Input
            id="name"
            name="display_name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={50}
          />
        </Field>
        <div>
          <label htmlFor="handle">Handle</label>
          <div className="handle-input">
            @
            <input
              id="handle"
              name="handle"
              value={handle}
              onChange={(e) =>
                setHandle(e.target.value.replace(/^@/, "").toLowerCase())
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
          <p id="handle-feedback" role="status">
            {renderHandleFeedback()}
          </p>
        </div>
        <fieldset className="profile-colors">
          <legend>
            Your color <span>· shown on your avatar and share cards</span>
          </legend>
          <ColorSwatches colors={colors} color={color} setColor={setColor} />
          <div className="shuffle-color">
            <span>{color} · on your avatar and share cards</span>
            {colors.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const others = colors.filter((c) => c !== color);
                  setColor(others[Math.floor(Math.random() * others.length)]);
                }}
              >
                Shuffle
              </button>
            )}
          </div>
        </fieldset>
        <Button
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
      <p>
        You can read, follow, react, save and post right away. On probation,
        your kukis reach only your followers at first.
      </p>
    </AuthLayout>
  );
}
