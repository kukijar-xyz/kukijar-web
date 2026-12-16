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
          <span className="settings-desktop-copy">
            Shown on your profile, kukis and in the top bar.
          </span>
          <span className="settings-mobile-copy">
            Shown on your profile and kukis.
          </span>
        </>
      );
    }

    return (
      <>
        JPEG, PNG or WebP, up to 5 MB.{" "}
        <span className="settings-desktop-copy">We crop it to a square. </span>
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
    <Stack className="settings-page">
      <header className="settings-mobile-header">
        <TextLink to={"/@" + me.handle} aria-label="Back to your profile">
          <ChevronLeft size={22} />
        </TextLink>
        <h1>Edit profile</h1>
        <Button
          type="submit"
          form="profile-form"
          disabled={!dirty || !name.trim() || profile.isPending}
          variant="primary"
        >
          {profile.isPending ? "Saving…" : "Save"}
        </Button>
      </header>
      <div className="settings-heading">
        <div>
          <Heading>Edit profile</Heading>
          <Text>This is how people see you next to your kukis and tracks.</Text>
        </div>
        <TextLink to={"/@" + me.handle}>View your profile</TextLink>
      </div>
      <Card className="profile-editor">
        <section className="profile-photo" aria-labelledby="photo-heading">
          <div className="profile-photo-avatar">
            <Avatar
              person={preview}
              size="profile"
              initialsColor="var(--color-white)"
            />
          </div>
          <div className="profile-photo-controls">
            <h2 id="photo-heading">Profile picture</h2>
            <Row>
              <label className="photo-upload">
                <Upload size={16} aria-hidden="true" />
                {renderPhotoLabel()}
                <input
                  type="file"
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
          <fieldset
            disabled={profile.isPending}
            className="profile-form-fieldset"
          >
            <div className="profile-fields">
              <Field
                id="name"
                label="Display name"
                help={
                  <>
                    Up to 50 characters.
                    <span className="settings-desktop-copy">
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
                    Bio <span className="profile-optional">(optional)</span>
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
                    <span className="settings-desktop-copy">
                      Your profile link is kukijar/@{me.handle}.{" "}
                    </span>
                    Usernames can’t be changed yet.
                  </>
                }
              >
                <div className="profile-username">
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
              <fieldset className="profile-colors">
                <legend>
                  Your color{" "}
                  <span className="color-name-mobile">· {color}</span>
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
              <div className="profile-preview">
                <Text>Preview</Text>
                <div>
                  <Avatar person={preview} initialsColor="var(--color-white)" />
                  <strong>{name.trim() || "Your name"}</strong>
                  <span>@{me.handle} · 2h</span>
                </div>
              </div>
            </div>
            <div className="profile-save">
              <Text>{dirty ? "You have unsaved changes" : ""}</Text>
              <Row>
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
      <Card className="appearance-panel">
        <Heading level={2}>Appearance</Heading>
        <Text>
          Choose how kukijar looks. It changes right away and is saved to your
          account.
        </Text>
        <div
          role="radiogroup"
          aria-label="Appearance"
          className="appearance-options"
          aria-busy={appearance.isPending}
        >
          {(["light", "dark", "system"] as const).map((theme) => (
            <label className="appearance-option" key={theme}>
              <input
                type="radio"
                name="appearance"
                value={theme}
                checked={mode === theme}
                disabled={appearance.isPending}
                onChange={() => appearance.mutate(theme)}
              />
              <ThemePreview theme={theme} />
              <span className="appearance-label">
                <i />
                {theme[0].toUpperCase() + theme.slice(1)}
              </span>
              <span className="appearance-description">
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

        <Text>
          {mode === "system"
            ? "System follows your phone or computer and switches with it, for example dark after sunset."
            : "Applies on every device where you’re signed in. Pick System to follow each device instead."}
        </Text>
        <div className="appearance-status">
          {" "}
          <Status
            error={appearance.isError}
            errorTitle="Couldn’t save your appearance"
          >
            {appearance.error?.message || renderAppearanceStatus()}
          </Status>
        </div>
      </Card>
      <Row className="settings-signout">
        <Text>Signed in with {providerLabel(me.provider)}</Text>
        <Form method="post" action="/logout" pending="Signing out…">
          <Button type="submit">Sign out</Button>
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
