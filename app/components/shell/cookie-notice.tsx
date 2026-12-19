import { clsx } from "clsx";
import { useEffect, useState } from "react";
import { Button, TextLink } from "@components/ui";

export function CookieNotice() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        setOpen(!document.cookie.split("; ").some((cookie) => cookie.startsWith("kk_notice=")));

        document.cookie =
            "tz=" +
            encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone) +
            "; Path=/; Max-Age=31536000; SameSite=Lax" +
            (location.protocol === "https:" ? "; Secure" : "");
    }, []);

    if (!open) {
        return null;
    }

    return (
        <section
            role="region"
            aria-labelledby="cookie-heading"
            className={clsx(
                "cookie-notice fixed inset-x-3 bottom-3 z-30 flex flex-col gap-3 rounded-[18px] border border-line",
                "bg-card p-5 text-content shadow-[0_12px_32px_rgb(22_22_26/14%)]",
                "desktop:right-auto desktop:bottom-6 desktop:left-6 desktop:w-100 desktop:gap-3.5 desktop:p-5.5",
                "desktop:shadow-[0_12px_32px_rgb(22_22_26/12%)] dark:shadow-[0_12px_32px_rgb(0_0_0/50%)]",
            )}
        >
            <h2 id="cookie-heading" className="text-[17px] leading-ui font-bold">
                We use cookies
            </h2>
            <p className="text-sm leading-[1.55] text-body">
                We use essential cookies for basic site functions and for analytics. By using
                kukijar, you agree to this.
            </p>
            <Button
                variant="primary"
                className="h-12 min-h-12 w-full rounded-xl border border-ink text-label leading-ui desktop:h-11 desktop:min-h-11 desktop:text-sm desktop:leading-ui"
                onClick={() => {
                    document.cookie =
                        "kk_notice=1; Path=/; Max-Age=31536000; SameSite=Lax" +
                        (location.protocol === "https:" ? "; Secure" : "");

                    setOpen(false);
                }}
            >
                OK, got it
            </Button>
            <TextLink
                to="/privacy"
                className="self-center py-1 text-caption leading-ui text-secondary underline-offset-2 desktop:self-stretch desktop:py-0"
            >
                Privacy policy
            </TextLink>
        </section>
    );
}
