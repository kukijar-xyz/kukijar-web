import { ErrorToast } from "./ui/error-toast";
import {
    createContext,
    useContext,
    useEffect,
    useRef,
    type ComponentProps,
    type ReactNode,
} from "react";
import { Form as RouterForm, useActionData, useFormAction, useNavigation } from "react-router";

export const PendingContext = createContext(false);

export function usePendingForm() {
    return useContext(PendingContext);
}

export function Form({
    children,
    pending = "Saving…",
    ...props
}: ComponentProps<typeof RouterForm> & { pending?: string }) {
    const navigation = useNavigation();
    const action = useFormAction(props.action);

    const busy =
        navigation.state !== "idle" &&
        navigation.formAction === new URL(action, "http://local").pathname;

    const ref = useRef<HTMLFormElement>(null);
    const data = useActionData() as { error?: string; saved?: boolean; field?: string } | undefined;

    useEffect(() => {
        if (data?.error) {
            let field;

            if (data.field) {
                field = ref.current?.elements.namedItem(data.field);
            } else {
                field = null;
            }

            if (field instanceof HTMLElement) {
                field.focus();
            }
        }
    }, [data]);

    return (
        <PendingContext.Provider value={busy}>
            <RouterForm {...props} ref={ref} aria-busy={busy}>
                {children}
                {busy && (
                    <p role="status" className="mt-3 text-sm text-muted">
                        {pending}
                    </p>
                )}
            </RouterForm>
        </PendingContext.Provider>
    );
}

export function FormFeedback({ error, success }: { error?: string; success?: ReactNode }) {
    if (error) {
        return <ErrorToast>{error}</ErrorToast>;
    }

    if (success) {
        return (
            <p role="status" className="text-sm text-success">
                {success}
            </p>
        );
    }

    return null;
}
