import type { ReactNode } from "react";
import { Brand } from "./shell/brand";
import { cn } from "./ui";

export function AuthLayout({ children, className }: { children: ReactNode; className?: string }) {
    return (
        <main
            id="main"
            className={cn(
                "sign-in flex min-h-dvh flex-col items-center gap-5 px-4 pt-7 pb-10 leading-ui desktop:gap-7 desktop:px-6 desktop:py-14",
                className,
            )}
        >
            <Brand className="login-brand text-action" />
            {children}
        </main>
    );
}
