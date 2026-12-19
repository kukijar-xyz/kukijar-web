import { Providers } from "../../components/providers";
import { useEffect } from "react";
import { redirect, useLoaderData, type LoaderFunctionArgs } from "react-router";
import { safeNext, viewer } from "../../api/http.server";
import { AuthLayout } from "../../components/auth-layout";
import { ErrorToast, TextLink } from "../../components/ui";
import { metadata } from "../../meta";

export async function loader({ request }: LoaderFunctionArgs) {
    const url = new URL(request.url);

    if (await viewer(request)) {
        throw redirect(safeNext(url.searchParams.get("next")));
    }

    return {
        next: safeNext(url.searchParams.get("next")),
        cancelled: url.searchParams.get("cancelled") === "1",
        failed: url.searchParams.get("failed") === "1",
        signedout: url.searchParams.get("signedout") === "1",
    };
}

export const meta = () => metadata("Sign in · kukijar", "Learn and build in public.");

export default function Login() {
    const { next, cancelled, failed, signedout } = useLoaderData<typeof loader>();
    let error = null;

    if (cancelled) {
        error = "Sign-in was cancelled. Try again.";
    } else if (failed) {
        error = "We couldn’t sign you in. Try again.";
    }

    useEffect(() => {
        if (signedout) {
            for (const key of Object.keys(localStorage)) {
                if (key.startsWith("kk-draft:")) {
                    localStorage.removeItem(key);
                }
            }
        }
    }, [signedout]);

    return (
        <AuthLayout>
            <section
                className="flex w-full max-w-105 flex-col gap-5 rounded-sheet border border-line bg-card px-4.5 py-5.5 desktop:rounded-panel desktop:p-8"
                aria-labelledby="sign-in-title"
            >
                <header>
                    <h1
                        className="mb-1.5 text-dialog font-bold tracking-heading text-provider desktop:text-display dark:text-content"
                        id="sign-in-title"
                    >
                        Sign in to kukijar
                    </h1>
                    <p className="text-label leading-normal text-secondary">
                        Learn and build in public. Follow the tracks you want, react and save. New
                        here? Signing in creates your account.
                    </p>
                </header>
                {error && <ErrorToast>{error}</ErrorToast>}
                <Providers next={next} />
            </section>
            <aside className="flex w-full max-w-105 items-start gap-3 rounded-tile border border-dashed border-line-strong px-5 py-4">
                <span
                    className="text-xl leading-6 text-provider dark:text-content"
                    aria-hidden="true"
                >
                    🎟️
                </span>
                <p className="text-sm leading-normal text-body">
                    <strong className="font-semibold">Want to post?</strong> Anyone can post. Sign
                    in, then start a track. New members start on probation. Got an invite from a
                    member? Open its link to skip probation.
                </p>
            </aside>
            <TextLink
                className="text-caption leading-normal text-body underline-offset-2 hover:text-body"
                to="/privacy"
            >
                Privacy policy
            </TextLink>
        </AuthLayout>
    );
}
