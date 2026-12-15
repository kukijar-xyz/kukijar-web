import { useEffect, useState } from "react";
import { useLoaderData, type LoaderFunctionArgs } from "react-router";
import type { Me } from "../api/types";
import { client } from "../api/client";
import { page } from "../api/forms.server";
import { api, requireViewer, result } from "../api/http.server";
import { ApiButton } from "../components/api-form";
import {
  Card,
  Heading,
  Row,
  Stack,
  Tabs,
  Text,
  TextLink,
} from "../components/ui";

export const loader = ({ request }: LoaderFunctionArgs) =>
  page(async () => ({
    me: await requireViewer(request),
    drafts: await result(api(request).GET("/api/v1/drafts")),
  }));

export default function Drafts() {
  const { me, drafts } = useLoaderData<typeof loader>();
  const [recovery, setRecovery] = useState<{ id: string; title: string }[]>([]);
  useEffect(() => {
    try {
      const prefix = `kk-draft:${(me as Me).id || me.handle}:`;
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
    <Stack>
      <Heading>{me.name}</Heading>
      <Tabs
        value="drafts"
        items={[
          { value: "tracks", label: "Tracks", to: "/@" + me.handle },
          { value: "saved", label: "Saved", to: "/saved" },
          { value: "drafts", label: "Drafts", to: "/drafts" },
        ]}
      />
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
      {drafts.drafts?.map((draft) => (
        <Card key={draft.id}>
          <Row className="justify-between">
            <TextLink to={"/write?draft=" + draft.id}>
              {draft.title || "Untitled draft"}
            </TextLink>
            <ApiButton
              action={() =>
                client.DELETE("/api/v1/drafts/{id}", {
                  params: { path: { id: draft.id! } },
                })
              }
              onSuccess={() => setDeletedId(draft.id)}
              pending="Deleting…"
              variant="ghost"
            >
              Delete
            </ApiButton>
          </Row>
          <Text muted>{draft.track}</Text>
        </Card>
      ))}
      {!drafts.drafts?.length && (
        <Text>
          No drafts yet. <TextLink to="/write">Post a kuki</TextLink>
        </Text>
      )}
    </Stack>
  );
}
