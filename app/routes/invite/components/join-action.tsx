import { useNavigate } from "react-router";
import { capture } from "../../../analytics";
import { client } from "../../../api/client";
import { ApiButton } from "../../../components/api-form";
import { Providers } from "../../../components/providers";
import type { loader } from "..";

type Data = Awaited<ReturnType<typeof loader>>;

export function JoinAction({ invite, me }: { invite: Data["invite"]; me: Data["me"] }) {
    const navigate = useNavigate();

    if (me) {
        return (
            <ApiButton
                action={() =>
                    client.POST("/api/v1/invites/{code}/accept", {
                        params: { path: { code: invite.code! } },
                    })
                }
                refresh={false}
                pending="Accepting…"
                onSuccess={() => {
                    const inviter_id = invite.inviter?.id;

                    capture("invite_accepted", {
                        distinct_id: me?.id,
                        inviter_id,
                        inviter_handle: invite.inviter?.handle,
                        $set: { inviter_id, probation: false },
                    });

                    return navigate("/tracks/new");
                }}
                variant="primary"
            >
                Accept invite and start a track
            </ApiButton>
        );
    }

    return (
        <>
            <h2 className="text-label font-bold text-provider">Accept and create your account</h2>
            <Providers next={"/invite/" + invite.code} />
        </>
    );
}
