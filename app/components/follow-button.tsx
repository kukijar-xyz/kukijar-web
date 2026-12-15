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
  if (!me) {
    return <LinkButton to="/login">Follow track</LinkButton>;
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
        success="Unfollowed"
      >
        Unfollow
      </ApiButton>
    );
  }
  return (
    <ApiButton
      action={() =>
        client.PUT("/api/v1/tracks/{id}/follow", { params: { path: { id } } })
      }
      pending="Following…"
      success="Following"
    >
      Follow track
    </ApiButton>
  );
}
