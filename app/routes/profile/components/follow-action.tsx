import type { Schema } from "../../../api/types";
import { FollowPicker } from "../../../components/follow-picker";
import { LinkButton } from "../../../components/ui";
import { useViewer } from "../../../context";

export function FollowAction({ profile }: { profile: Schema<"Profile"> }) {
    const me = useViewer();

    if (me) {
        return <FollowPicker profile={profile} />;
    }

    return <LinkButton to="/login">Follow</LinkButton>;
}
