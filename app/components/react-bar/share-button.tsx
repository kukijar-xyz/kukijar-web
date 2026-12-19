import * as m from "motion/react-m";
import { Check, Share } from "lucide-react";
import { useEffect, useState } from "react";
import { postPath } from "@app/post-path";
import { Button, ErrorToast } from "@components/ui";

export function ShareButton({ post }: { post: { id?: string; share_url?: string } }) {
    const [copied, setCopied] = useState(false);
    const [manualLink, setManualLink] = useState("");
    const [shareError, setShareError] = useState("");

    useEffect(() => {
        if (!copied) {
            return;
        }

        const timeout = setTimeout(() => setCopied(false), 1600);

        return () => clearTimeout(timeout);
    }, [copied]);

    async function share() {
        const url = new URL(postPath(post), location.origin).href;

        setManualLink("");
        setShareError("");

        if (navigator.share) {
            try {
                await navigator.share({ url });

                return;
            } catch (error) {
                if (error instanceof Error && error.name === "AbortError") {
                    return;
                }

                setShareError("Couldn’t share the link");
                setManualLink(url);

                return;
            }
        }

        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
        } catch {
            setShareError("Couldn’t copy the link");
            setManualLink(url);
        }
    }

    return (
        <>
            <Button
                variant="ghost"
                className="share-post"
                aria-label={copied ? "Link copied" : "Share"}
                onClick={share}
            >
                {copied ? (
                    <m.span
                        className="inline-flex"
                        initial={{ scale: 0.6, rotate: -18 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: "spring", stiffness: 540, damping: 20 }}
                    >
                        <Check size={17} />
                    </m.span>
                ) : (
                    <Share size={17} />
                )}
                Share
            </Button>
            {manualLink && (
                <input
                    aria-label="Copy post link"
                    readOnly
                    autoFocus
                    value={manualLink}
                    onFocus={(event) => event.currentTarget.select()}
                    onBlur={() => setManualLink("")}
                />
            )}
            {shareError && <ErrorToast title={shareError} onDismiss={() => setShareError("")} />}
        </>
    );
}
