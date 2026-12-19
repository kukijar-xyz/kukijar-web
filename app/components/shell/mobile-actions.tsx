import { Search, SlidersHorizontal } from "lucide-react";
import { LinkButton } from "@components/ui";

export function MobileActions({
    signedIn,
    policy,
}: {
    signedIn: boolean;
    // True on the house rules and privacy pages.
    policy: boolean;
}) {
    if (signedIn && policy) {
        return (
            <>
                <LinkButton to="/search" variant="ghost" aria-label="Search">
                    <Search size={20} />
                </LinkButton>
                <LinkButton to="/">Done</LinkButton>
            </>
        );
    }

    if (!signedIn) {
        return (
            <>
                <LinkButton to="/explore" variant="ghost" aria-label="Explore">
                    <Search size={20} />
                </LinkButton>
                <LinkButton to="/login" variant="primary">
                    Sign in
                </LinkButton>
            </>
        );
    }

    return (
        <LinkButton to="/following" variant="ghost" aria-label="Manage what you follow">
            <SlidersHorizontal size={20} />
        </LinkButton>
    );
}
