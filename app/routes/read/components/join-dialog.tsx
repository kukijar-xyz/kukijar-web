import { useState } from "react";
import { capture } from "../../../analytics";
import { ApiForm } from "../../../components/api-form";
import { Button, Dialog, Field, Input, Textarea } from "../../../components/ui";
import { requestJoin } from "../api/request-join";
import type { loader } from "..";

type Read = Awaited<ReturnType<typeof loader>>["read"];

export function JoinDialog({ read }: { read: Read }) {
    const [join, setJoin] = useState(false);
    const first = read.host?.name?.split(" ")[0] || "The host";

    return (
        <Dialog
            sheet
            open={join}
            onOpenChange={setJoin}
            trigger={<Button variant="primary">Join this read</Button>}
            title="Join this read"
            className="join-read"
            description={
                <>
                    {" "}
                    {first} reads your answer and approves members.{" "}
                    <span className="max-desktop:hidden">As a member you</span>
                    <span className="desktop:hidden">You</span> get your own track with the{" "}
                    {read.chapters} chapters as its roadmap.
                    <span className="max-desktop:hidden">
                        {" "}
                        Kukis you post to a chapter also show on that chapter's page.
                    </span>
                </>
            }
        >
            <ApiForm
                className="join-form"
                submit={(form) => requestJoin(read.slug!, form)}
                onSuccess={() => {
                    capture("read_join_requested", {
                        club_id: read.id,
                        club_slug: read.slug,
                    });

                    setJoin(false);
                }}
            >
                <small>{first} asks</small>
                <Field
                    id="answer"
                    label={read.question || "Why would you like to join?"}
                    help={
                        <>
                            Only {first} sees your answer.
                            <span className="max-desktop:hidden">
                                {" "}
                                It is deleted after the decision.
                            </span>
                        </>
                    }
                >
                    <Textarea id="answer" rows={3} name="answer" required maxLength={1000} />
                </Field>
                <Field id="track" label="Track name">
                    <Input
                        id="track"
                        name="track_name"
                        defaultValue={"Reading " + read.title?.slice(0, 72)}
                        required
                        maxLength={80}
                    />
                </Field>
                <div>
                    <Button type="button" variant="ghost" onClick={() => setJoin(false)}>
                        Cancel
                    </Button>
                    <Button type="submit" variant="primary">
                        Send request
                    </Button>
                </div>
            </ApiForm>
        </Dialog>
    );
}
