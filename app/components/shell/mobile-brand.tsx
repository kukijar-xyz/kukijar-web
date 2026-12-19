import { ArrowLeft } from "lucide-react";
import { TextLink } from "../ui";
import { Brand } from "./brand";

export function MobileBrand({ home }: { home: boolean }) {
    if (home) {
        return <Brand />;
    }

    return (
        <TextLink to="/">
            <ArrowLeft aria-label="Back to feed" />
        </TextLink>
    );
}
