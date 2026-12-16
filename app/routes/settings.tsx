import { providerLabel } from "../components/providers";
import { useMutation } from "@tanstack/react-query";
import { ChevronLeft, Lock, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  useLoaderData,
  useRevalidator,
  type LoaderFunctionArgs,
} from "react-router";
import { client, RequestError } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import type { Me } from "../api/types";
import { useAppContext } from "../context";
import { ApiButton } from "../components/api-form";
import { Form } from "../components/form";
import {
  Avatar,
  Button,
  Card,
  Field,
  Heading,
  Input,
  Row,
  Stack,
  Status,
  Text,
  Textarea,
  TextLink,
} from "../components/ui";
import { ColorSwatches } from "../components/color-swatches";

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => ({
    me: await requireViewer(request),
    colors: await result(api(request).GET("/api/v1/colors")),
  }));

export default function Settings() {
  const { me, colors } = useLoaderData<typeof loader>();
  const revalidator = useRevalidator();
  const [name, setName] = useState(me.name || "");
  const [bio, setBio] = useState(me.bio || "");
  const [color, setColor] = useState(me.color || "violet");
  const { theme: mode, setTheme } = useAppContext();
  const dirty = name !== me.name || bio !== me.bio || color !== me.color;
  const preview = { ...me, name, color };
  const form = useRef<HTMLFormElement>(null);
  const profile = useMutation({
    mutationFn: () =>
      client.PATCH("/api/v1/me", { body: { display_name: name, bio, color } }),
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
  const photo = useMutation({
    mutationFn: (file: File) => {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        throw new Error(
          "That file type isn’t supported. Use a JPEG, PNG or WebP image.",
        );
      }

      if (file.size > 5 * 1024 * 1024) {
        throw new Error("That image is over 5 MB. Try a smaller one.");
      }

      const form = new FormData();
      form.set("photo", file);

      return client.PUT("/api/v1/me/avatar", { body: form as never });
    },
    onSuccess: () => revalidator.revalidate(),
  });
  const appearance = useMutation({
    mutationFn: (theme: NonNullable<Me["theme"]>) =>
      client.PATCH("/api/v1/me", { body: { theme } }),
    onMutate: (theme) => {
      const previous = mode;
      setTheme(theme);

      return previous;
    },
    onError: (_error, _theme, previous) => {
      const restored = previous || me.theme || "system";
      setTheme(restored);
    },
    onSuccess: () => revalidator.revalidate(),
  });

  function renderPhotoLabel() {
    if (photo.isPending) {
      return "Uploading…";
    }

    if (me.photo_url) {
      return "Change photo";
    }

    return "Upload photo";
  }

  function renderPhotoStatus() {
    if (photo.isPending) {
      return "Uploading photo…";
    }

    if (photo.isSuccess) {
      return "Photo updated";
    }

    return null;
  }

  function renderPhotoHelp() {
    if (me.photo_url) {
      return (
        <>
          <span className="max-desktop:hidden">
            Shown on your profile, kukis and in the top bar.
          </span>
          <span className="desktop:hidden">
            Shown on your profile and kukis.
          </span>
        </>
      );
    }

    return (
      <>
        JPEG, PNG or WebP, up to 5 MB.{" "}
        <span className="max-desktop:hidden">We crop it to a square. </span>
        Without a photo, your initials are shown on your color.
      </>
    );
  }

  function renderSaveStatus() {
    if (profile.isPending) {
      return "Saving…";
    }

    if (profile.isSuccess && !dirty) {
      return "Changes saved";
    }

    return null;
  }

  function renderAppearanceStatus() {
    if (appearance.isPending) {
      return "Saving appearance…";
    }

    if (appearance.isSuccess) {
      if (mode === "system") {
        return "Saved. Following your device.";
      }

      return `Saved. ${mode === "dark" ? "Dark" : "Light"} on all your devices.`;
    }

    return null;
  }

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
          <h1 className="text-3xl leading-ui font-bold tracking-heading">
            Edit profile
          </h1>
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
        <section
          className="flex flex-wrap items-center gap-3 max-desktop:flex-col desktop:gap-6 desktop:border-b desktop:border-line-soft desktop:p-6"
          aria-labelledby="photo-heading"
        >
          <div className="profile-photo-avatar">
            <Avatar
              person={preview}
              size="profile"
              initialsColor="var(--color-white)"
            />
          </div>
          <div className="profile-photo-controls flex flex-none flex-col gap-3 max-desktop:items-center desktop:grow desktop:shrink desktop:basis-65 desktop:gap-2.5">
            <h2
              className="text-label leading-ui font-semibold max-desktop:hidden"
              id="photo-heading"
            >
              Profile picture
            </h2>
            <Row>
              <label className="photo-upload relative inline-flex h-11.5 cursor-pointer items-center gap-2 rounded-xl border border-ink bg-card px-4 text-label font-semibold text-action desktop:h-10 desktop:rounded-input desktop:text-sm desktop:leading-excerpt">
                <Upload size={16} aria-hidden="true" />
                {renderPhotoLabel()}
                <input
                  type="file"
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                  aria-label="Upload photo"
                  aria-describedby="photo-help"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={photo.isPending}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    if (file) {
                      photo.mutate(file);
                    }

                    event.currentTarget.value = "";
                  }}
                />
              </label>
              {me.photo_url && (
                <ApiButton
                  variant="ghost"
                  action={() => client.DELETE("/api/v1/me/avatar")}
                  pending="Removing…"
                  success="Photo removed"
                >
                  Remove photo
                </ApiButton>
              )}
            </Row>
            <Status
              error={photo.isError}
              errorTitle="Couldn’t upload your photo"
            >
              {photo.error?.message || renderPhotoStatus()}
            </Status>
            <Text id="photo-help">{renderPhotoHelp()}</Text>
          </div>
        </section>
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
            <div className="profile-fields flex flex-col gap-5 p-4 max-desktop:rounded-card max-desktop:border max-desktop:border-line max-desktop:bg-card desktop:gap-6 desktop:p-6">
              <Field
                id="name"
                label="Display name"
                help={
                  <>
                    Up to 50 characters.
                    <span className="max-desktop:hidden">
                      {" "}
                      Shown above your kukis.
                    </span>
                  </>
                }
              >
                <Input
                  id="name"
                  aria-describedby="name-help"
                  name="display_name"
                  autoComplete="name"
                  required
                  maxLength={50}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </Field>
              <Field
                id="bio"
                label={
                  <>
                    Bio{" "}
                    <span className="font-normal text-muted">(optional)</span>
                  </>
                }
                help="Up to 160 characters. What you’re learning, or where you’re coming from."
              >
                <Textarea
                  id="bio"
                  aria-describedby="bio-help"
                  name="bio"
                  rows={3}
                  maxLength={160}
                  value={bio}
                  onChange={(event) => setBio(event.target.value)}
                />
              </Field>
              <Field
                id="handle"
                label="Username"
                help={
                  <>
                    <span className="max-desktop:hidden">
                      Your profile link is kukijar/@{me.handle}.{" "}
                    </span>
                    Usernames can’t be changed yet.
                  </>
                }
              >
                <div className="profile-username flex h-12 items-center gap-2 rounded-xl border border-line bg-page px-3.5 text-muted">
                  <span aria-hidden="true">@</span>
                  <Input
                    id="handle"
                    aria-describedby="handle-help"
                    value={me.handle}
                    readOnly
                  />
                  <Lock size={16} aria-hidden="true" />
                </div>
              </Field>
              <fieldset className="min-w-0">
                <legend className="mb-2.5 text-label leading-ui font-semibold">
                  Your color{" "}
                  <span className="font-normal text-muted capitalize desktop:hidden">
                    · {color}
                  </span>
                </legend>
                <ColorSwatches
                  colors={colors.colors ?? []}
                  color={color}
                  setColor={setColor}
                  showName
                />
                <Text>
                  {me.photo_url
                    ? "Used for your share cards and the dot next to your tracks. Your photo replaces the initials."
                    : "Used for your initials avatar, your share cards and the dot next to your tracks."}
                </Text>
              </fieldset>
              <div className="profile-preview hidden flex-col gap-2.5! desktop:flex">
                <Text className="font-semibold tracking-eyebrow uppercase">
                  Preview
                </Text>
                <div className="flex flex-wrap items-center gap-2.5 rounded-card border border-line px-4.5 py-3.5">
                  <Avatar person={preview} initialsColor="var(--color-white)" />
                  <strong className="text-label font-semibold">
                    {name.trim() || "Your name"}
                  </strong>
                  <span className="text-sm leading-excerpt text-muted">
                    @{me.handle} · 2h
                  </span>
                </div>
              </div>
            </div>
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
          <Status
            error={profile.isError}
            errorTitle="Couldn’t save your profile"
          >
            {profile.error?.message || renderSaveStatus()}
          </Status>
        </form>
      </Card>
      <Card className="appearance-panel flex flex-col gap-3.5 p-4 desktop:p-6">
        <Heading
          className="text-label leading-ui font-semibold tracking-normal desktop:text-subtitle"
          level={2}
        >
          Appearance
        </Heading>
        <Text className="text-sm leading-copy text-secondary">
          Choose how kukijar looks. It changes right away and is saved to your
          account.
        </Text>
        <div
          role="radiogroup"
          aria-label="Appearance"
          className="grid grid-cols-3 gap-2 desktop:gap-3"
          aria-busy={appearance.isPending}
        >
          {(["light", "dark", "system"] as const).map((theme) => (
            <label
              className="appearance-option relative flex min-w-0 cursor-pointer flex-col gap-2 rounded-tile border border-line bg-card p-2 has-checked:border-ink has-checked:ring-1 has-checked:ring-ink desktop:gap-2.5 desktop:p-2.5"
              key={theme}
            >
              <input
                type="radio"
                className="absolute inset-0 z-1 size-full cursor-pointer opacity-0"
                name="appearance"
                value={theme}
                checked={mode === theme}
                disabled={appearance.isPending}
                onChange={() => appearance.mutate(theme)}
              />
              <ThemePreview theme={theme} />
              <span className="appearance-label flex items-center gap-2 text-sm leading-ui font-semibold desktop:text-label">
                <i />
                {theme[0].toUpperCase() + theme.slice(1)}
              </span>
              <span className="-mt-2 pl-6.5 text-caption leading-ui text-muted max-desktop:hidden">
                {
                  {
                    light: "Warm off-white",
                    dark: "Easier at night",
                    system: "Matches your device",
                  }[theme]
                }
              </span>
            </label>
          ))}
        </div>

        <Text className="text-caption leading-copy text-muted">
          {mode === "system"
            ? "System follows your phone or computer and switches with it, for example dark after sunset."
            : "Applies on every device where you’re signed in. Pick System to follow each device instead."}
        </Text>
        <div className="appearance-status min-h-4.5 text-caption leading-ui text-success">
          {" "}
          <Status
            error={appearance.isError}
            errorTitle="Couldn’t save your appearance"
          >
            {appearance.error?.message || renderAppearanceStatus()}
          </Status>
        </div>
      </Card>
      <Row className="justify-between px-1 pt-1 max-desktop:flex-col max-desktop:items-stretch max-desktop:gap-2">
        <Text className="text-caption text-secondary max-desktop:text-center desktop:text-sm desktop:leading-excerpt">
          Signed in with {providerLabel(me.provider)}
        </Text>
        <Form method="post" action="/logout" pending="Signing out…">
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

function ThemePreview({ theme }: { theme: "light" | "dark" | "system" }) {
  const miniature = (palette: string) => (
    <span className={`theme-miniature theme-miniature-${palette}`}>
      <span className="theme-miniature-bar">
        <i />
        <i />
        <i />
      </span>
      <span className="theme-miniature-card">
        <span>
          <i />
          <i />
        </span>
        <i />
        <i />
      </span>
    </span>
  );

  function renderThemePreview() {
    if (theme === "system") {
      return (
        <>
          <span className="theme-half theme-half-light">
            {miniature("light")}
          </span>
          <span className="theme-half theme-half-dark">
            {miniature("dark")}
          </span>
        </>
      );
    }

    return miniature(theme);
  }

  return (
    <span aria-hidden="true" className={`theme-preview theme-preview-${theme}`}>
      {renderThemePreview()}
    </span>
  );
}
