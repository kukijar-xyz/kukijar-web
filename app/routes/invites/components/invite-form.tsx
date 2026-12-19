import { capture } from "../../../analytics";
import { ApiForm } from "../../../components/api-form";
import { Button } from "../../../components/ui";
import { createInvite } from "../api/create-invite";

export function InviteForm({
    probation,
    left,
    onCreated,
}: {
    probation?: boolean;
    left?: number;
    onCreated: (code?: string) => void;
}) {
    if (!probation && !!left) {
        return (
            <ApiForm
                className="rounded-card border border-line bg-card p-4 desktop:p-5.5"
                submit={createInvite}
                onSuccess={({ data }) => {
                    capture("invite_created", { has_note: !!data?.note?.trim() });
                    onCreated(data?.code);
                }}
            >
                <h2 className="text-subtitle font-bold max-desktop:hidden">New invite link</h2>
                <label className="mb-3.5 block text-sm leading-ui font-semibold desktop:my-4.5">
                    Who is it for? <span>(optional)</span>
                    <input name="for_name" maxLength={80} />
                    <small>
                        Only for you
                        <span className="max-desktop:hidden">
                            , so you remember who each link went to
                        </span>
                        .
                    </small>
                </label>
                <label className="mb-3.5 block text-sm leading-ui font-semibold desktop:my-4.5">
                    A note for them <span>(optional)</span>
                    <textarea
                        className="resize-none h-29.5 desktop:h-23.5"
                        name="note"
                        maxLength={280}
                    />
                    <small>Shown on their invitation page. Up to 280 characters.</small>
                </label>
                <div className="flex items-center gap-3 max-desktop:flex-col">
                    <Button
                        className="h-12 max-desktop:w-full desktop:h-11"
                        type="submit"
                        variant="primary"
                    >
                        Create invite link
                    </Button>
                    <small>Uses 1 invite. Works once, for 14 days.</small>
                </div>
            </ApiForm>
        );
    }

    return (
        <p>
            {probation
                ? "Invites unlock when your probation ends."
                : "No invites left. You earn more when readers value your kukis."}
        </p>
    );
}
