import { useMutation } from "@tanstack/react-query";
import { ChevronLeft, Lock } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  useLoaderData,
  useRevalidator,
  type LoaderFunctionArgs,
} from "react-router";
import { client, RequestError } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import type { Me } from "../api/types";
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
import { authorColor } from "../components/ui/colors";
export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => ({
    me: (await requireViewer(request)) as Me,
    colors: await result(api(request).GET("/api/v1/colors")),
  }));
export default function Settings() {
  const { me, colors } = useLoaderData<typeof loader>();
  const revalidator = useRevalidator();
  const [name, setName] = useState(me.name || "");
  const [bio, setBio] = useState(me.bio || "");
  const [color, setColor] = useState(me.color || "violet");
  const [mode, setMode] = useState<NonNullable<Me["theme"]>>(
    me.theme || "system",
  );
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
    const field =
      error instanceof RequestError && error.field
        ? form.current?.elements.namedItem(error.field)
        : null;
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
      setMode(theme);
      applyTheme(theme);
      return previous;
    },
    onError: (_error, _theme, previous) => {
      const restored = previous || me.theme || "system";
      setMode(restored);
      applyTheme(restored);
    },
    onSuccess: () => revalidator.revalidate(),
  });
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
            <Avatar person={preview} size="profile" />
          </div>
          <div className="profile-photo-controls">
            <h2 id="photo-heading">Profile picture</h2>
            <Row>
              <label className="photo-upload">
                <svg
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                </svg>
                {photo.isPending
                  ? "Uploading…"
                  : me.photo_url
                    ? "Change photo"
                    : "Upload photo"}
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
            <Status error={photo.isError}>
              {photo.error?.message ||
                (photo.isPending
                  ? "Uploading photo…"
                  : photo.isSuccess
                    ? "Photo updated"
                    : null)}
            </Status>
            <Text id="photo-help">
              {me.photo_url ? (
                <>
                  <span className="settings-desktop-copy">
                    Shown on your profile, kukis and in the top bar.
                  </span>
                  <span className="settings-mobile-copy">
                    Shown on your profile and kukis.
                  </span>
                </>
              ) : (
                <>
                  JPEG, PNG or WebP, up to 5 MB.{" "}
                  <span className="settings-desktop-copy">
                    We crop it to a square.{" "}
                  </span>
                  Without a photo, your initials are shown on your color.
                </>
              )}
            </Text>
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
                help="Up to 50 characters. Shown above your kukis."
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
                <div className="color-swatches">
                  {colors.colors?.map((option) => (
                    <label
                      key={option}
                      className="color-swatch"
                      style={
                        { "--swatch": authorColor(option) } as CSSProperties
                      }
                    >
                      <input
                        type="radio"
                        name="color"
                        value={option}
                        aria-label={option}
                        checked={color === option}
                        onChange={() => setColor(option)}
                      />
                      <span />
                    </label>
                  ))}
                  <span className="color-name">{color}</span>
                </div>
                <Text>
                  {me.photo_url
                    ? "Used for your share cards and the dot next to your tracks. Your photo replaces the initials."
                    : "Used for your initials avatar, your share cards and the dot next to your tracks."}
                </Text>
              </fieldset>
              <div className="profile-preview">
                <Text>Preview</Text>
                <div>
                  <Avatar person={preview} />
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
                  Save changes
                </Button>
              </Row>
            </div>
          </fieldset>
          <Status error={profile.isError}>
            {profile.error?.message ||
              (profile.isPending
                ? "Saving…"
                : profile.isSuccess && !dirty
                  ? "Changes saved"
                  : null)}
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
          <Status error={appearance.isError}>
            {appearance.error?.message ||
              (appearance.isPending
                ? "Saving appearance…"
                : appearance.isSuccess
                  ? mode === "system"
                    ? "Saved. Following your device."
                    : `Saved. ${mode === "dark" ? "Dark" : "Light"} on all your devices.`
                  : null)}
          </Status>
        </div>
      </Card>
      <Row className="settings-signout">
        <Text>
          Signed in with {me.provider === "github" ? "GitHub" : "Google"}
        </Text>
        <Form method="post" action="/logout">
          <Button type="submit">Sign out</Button>
        </Form>
      </Row>
    </Stack>
  );
}
function applyTheme(theme: NonNullable<Me["theme"]>) {
  document.documentElement.dataset.pick = theme;
  document.documentElement.dataset.theme =
    theme === "system"
      ? matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : theme;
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
  return (
    <span aria-hidden="true" className={`theme-preview theme-preview-${theme}`}>
      {theme === "system" ? (
        <>
          <span className="theme-half theme-half-light">
            {miniature("light")}
          </span>
          <span className="theme-half theme-half-dark">
            {miniature("dark")}
          </span>
        </>
      ) : (
        miniature(theme)
      )}
    </span>
  );
}
