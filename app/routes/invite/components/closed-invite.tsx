import { LinkButton } from "../../../components/ui";

export function ClosedInvite({ state }: { state?: string }) {
    return (
        <>
            <p>
                This invitation is {state}. You can still sign in without an invite and start on
                probation.
            </p>
            <LinkButton to="/login">Sign in without an invite</LinkButton>
        </>
    );
}
