import { Rss } from "lucide-react";

export function TrackRss({ href }: { href: string }) {
    return (
        <a className="track-rss" aria-label="RSS feed" href={href}>
            <Rss size={16} />
        </a>
    );
}
