import { useLocation } from "react-router";
import { LinkButton } from "./ui";

export function Pagination({ next }: { next?: string }) {
    const { pathname, search } = useLocation();
    const query = new URLSearchParams(search);

    query.set("cursor", next || "");

    if (next) {
        return <LinkButton to={pathname + "?" + query}>Older</LinkButton>;
    }

    return null;
}
