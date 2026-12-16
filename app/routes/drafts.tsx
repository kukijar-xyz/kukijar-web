import { metadata } from "../meta";
import { FilePenLine, Trash2 } from "lucide-react";
import { relativeDate } from "../components/posts";
import { Link } from "react-router";
import { ProfileHeader } from "../components/profile-header";
import { useEffect, useState } from "react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { ApiButton } from "../components/api-form";
import {
  EmptyState,
  Card,
  Heading,
  Row,
  Text,
  TextLink,
} from "../components/ui";

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => {
    const me = await requireViewer(request);

    return {
      me,
      profile: await result(
        api(request).GET("/api/v1/users/{handle}", {
          params: { path: { handle: me.handle! } },
        }),
      ),
      drafts: await result(api(request).GET("/api/v1/drafts")),
    };
  });

export const meta = () => metadata("Drafts · kukijar");

export default function Drafts() {
  const { me, drafts, profile } = useLoaderData<typeof loader>();
  const [recovery, setRecovery] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    try {
      const prefix = `kk-draft:${me.id || me.handle}:`;
      const copies = Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .map((key) => {
          const value = JSON.parse(localStorage.getItem(key) || "{}");

          return {
            id: key.slice(prefix.length),
            title:
              typeof value.content?.title === "string" && value.content.title
                ? value.content.title
                : "Untitled draft",
          };
        });
      setRecovery(copies);
    } catch {
      /* Server drafts remain available when device storage is unavailable. */
    }
  }, [me]);
  const [deletedId, setDeletedId] = useState<string>();

  return (
    <div className="profile-page leading-ui text-content">
      <ProfileHeader profile={profile} tab="Drafts" />
      {recovery.length > 0 && (
        <Card>
          <Heading level={2}>Unsaved on this device</Heading>
          <Text>
            These drafts have changes that haven't reached the server yet.
          </Text>
          {recovery.map((copy) => (
            <TextLink
              key={copy.id}
              to={"/write?draft=" + encodeURIComponent(copy.id)}
            >
              {copy.title}
            </TextLink>
          ))}
        </Card>
      )}
      {deletedId && (
        <Row>
          <Text>Draft deleted</Text>
          <ApiButton
            action={() =>
              client.POST("/api/v1/drafts/{id}/restore", {
                params: { path: { id: deletedId } },
              })
            }
            onSuccess={() => setDeletedId(undefined)}
            pending="Restoring…"
          >
            Undo
          </ApiButton>
        </Row>
      )}
      <div className="profile-library draft-list">
        {drafts.drafts?.map((draft) => (
          <article
            className="max-desktop:grid max-desktop:min-h-16.5 max-desktop:items-center max-desktop:gap-2.5 max-desktop:px-4 max-desktop:not-first:border-t max-desktop:not-first:border-line-soft"
            key={draft.id}
          >
            <Link to={"/write?draft=" + draft.id}>
              <small className="hidden desktop:block">{draft.track}</small>
              <h2 className="mb-0.5 truncate text-label leading-5 font-semibold desktop:line-clamp-3 desktop:leading-5.75 desktop:font-normal desktop:wrap-anywhere desktop:whitespace-normal">
                {draft.title || draft.preview || "Untitled draft"}
              </h2>
              {draft.preview && draft.title && (
                <p className="hidden text-label leading-5.75 wrap-anywhere desktop:line-clamp-2">
                  {draft.preview}
                </p>
              )}
              <span className="block truncate text-caption text-muted desktop:hidden">
                {relativeDate(draft.updated_at, "long")}
                {draft.track && " · " + draft.track}
              </span>
            </Link>
            <footer>
              <span className="max-desktop:hidden">
                Edited {relativeDate(draft.updated_at, "long")}
              </span>
              <ApiButton
                variant="ghost"
                aria-label={"Delete " + (draft.title || "draft")}
                action={() =>
                  client.DELETE("/api/v1/drafts/{id}", {
                    params: { path: { id: draft.id! } },
                  })
                }
                onSuccess={() => setDeletedId(draft.id)}
                pending="Deleting…"
              >
                <Trash2 size={17} />
              </ApiButton>
            </footer>
          </article>
        ))}
      </div>
      {!drafts.drafts?.length && !recovery.length && (
        <EmptyState icon={FilePenLine} title="No drafts yet.">
          <TextLink to="/write">Post a kuki</TextLink>
        </EmptyState>
      )}
    </div>
  );
}
