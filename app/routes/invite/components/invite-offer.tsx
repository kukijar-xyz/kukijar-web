import { Link } from "react-router";
import { TextLink } from "@components/ui";
import { expiry } from "@routes/invite/utils/expiry";
import { JoinAction } from "./join-action";
import type { loader } from "..";

type Data = Awaited<ReturnType<typeof loader>>;

export function InviteOffer({ invite, me }: { invite: Data["invite"]; me: Data["me"] }) {
    const first = invite.inviter?.name?.split(" ")[0];

    return (
        <>
            <div className="invite-benefits">
                <h2 className="text-label font-bold text-provider">What this invite gives you</h2>
                <div>
                    <span>✍️</span>
                    <p>
                        <strong>Start as a full member</strong>You skip probation. Your kukis show
                        in feeds, on Explore and on topic pages from the first one.
                    </p>
                </div>
                <div>
                    <span>🤝</span>
                    <p>
                        <strong>{first} vouches for you</strong>Your profile shows “Invited by{" "}
                        <Link to={"/@" + invite.inviter?.handle}>{invite.inviter?.name}</Link>
                        ”. How you post reflects on both of you.
                    </p>
                </div>
                <div>
                    <span>🎟️</span>
                    <p>
                        <strong>Invite others right away</strong>You get 2 invites of your own when
                        you accept.
                    </p>
                </div>
            </div>
            <details className="border-y border-line py-4 text-sm leading-excerpt">
                <summary className="cursor-pointer text-label leading-ui font-semibold text-provider">
                    The house rules (3)
                </summary>
                <ol>
                    <li>Every kuki goes in a track.</li>
                    <li>Show the real work.</li>
                    <li>React to the work, not the person.</li>
                </ol>
                <TextLink to="/rules">Read the full house rules</TextLink>
            </details>
            <JoinAction invite={invite} me={me} />
            <small className="text-center text-caption text-muted">
                Single-use invite
                {invite.expires_at && " · expires on " + expiry(invite.expires_at)} · accepting
                means you agree to the house rules
            </small>
        </>
    );
}
