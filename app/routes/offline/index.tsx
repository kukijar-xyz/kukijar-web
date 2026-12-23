import { WifiOff } from "lucide-react";
import { EmptyState, LinkButton } from "@components/ui";
import { metadata } from "@app/meta";

// The service worker caches this page and shows it for any page that can't load offline.
export const meta = () => metadata("kukijar");

export default function Offline() {
    return (
        <EmptyState icon={WifiOff} title="You’re offline.">
            <p>Connect to the internet to see new kukis.</p>
            <LinkButton to="/" reloadDocument>
                Try again
            </LinkButton>
        </EmptyState>
    );
}
