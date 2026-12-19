import { TextLink } from "@components/ui";
import { resultHeading } from "@routes/search/utils/styles";

export function SectionTitle({
    title,
    kind,
    to,
}: {
    title: string;
    kind: "people" | "tracks" | "kukis";
    // The link to all results of this kind, or none when a filter is on.
    to?: string;
}) {
    return (
        <div className="flex items-center justify-between">
            <h2 className={resultHeading}>{title}</h2>
            {to && (
                <TextLink className="text-sm leading-ui font-medium max-desktop:hidden" to={to}>
                    All {kind}
                </TextLink>
            )}
        </div>
    );
}
