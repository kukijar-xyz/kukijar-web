import { Check, Plus } from "lucide-react";
import { client } from "../api/client";
import { useViewer } from "../routes/app";
import { ApiButton } from "./api-form";
import { LinkButton } from "./ui";

export function FollowButton({
  id,
  following,
}: {
  id: string;
  following?: boolean;
}) {
  const me = useViewer();
  const label = (
    <>
      <Plus size={14} aria-hidden="true" />
      <span>
        Follow<span className="follow-suffix"> track</span>
      </span>
    </>
  );
  if (!me) {
    return <LinkButton to="/login">{label}</LinkButton>;
  }
  if (following) {
    return (
      <ApiButton
        action={() =>
          client.DELETE("/api/v1/tracks/{id}/follow", {
            params: { path: { id } },
          })
        }
        pending="Unfollowing…"
        aria-pressed={true}
        aria-label="Unfollow track"
      >
        <Check size={14} aria-hidden="true" />
        Following
      </ApiButton>
    );
  }
  return (
    <ApiButton
      action={() =>
        client.PUT("/api/v1/tracks/{id}/follow", { params: { path: { id } } })
      }
      pending="Following…"
      aria-pressed={false}
    >
      {label}
    </ApiButton>
  );
}
