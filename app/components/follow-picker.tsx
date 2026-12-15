import { ChevronDown } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { client } from "../api/client";
import type { Schema } from "../api/types";
import { ApiForm } from "./api-form";
import { Button } from "./ui";

export function FollowPicker({ profile }: { profile: Schema<"Profile"> }) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(!!profile.follow?.all);
  const tracks = profile.tracks ?? [];
  const selected = tracks.filter((t) =>
    profile.follow?.tracks?.includes(t.id!),
  );

  let label;
  if (profile.follow?.all) {
    label = "Following all tracks";
  } else if (selected.length) {
    label = "Following " + selected.length + " of " + tracks.length + " tracks";
  } else {
    label = "Follow";
  }

  return (
    <Popover.Root
      modal
      open={open}
      onOpenChange={(next) => {
        setAll(!!profile.follow?.all);
        setOpen(next);
      }}
    >
      <Popover.Trigger asChild>
        <Button variant="primary">
          {label}
          <ChevronDown size={14} />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="follow-picker"
          aria-label={"Follow " + profile.name}
        >
          <h2>Follow {profile.name}</h2>
          <ApiForm
            success=""
            pending="Saving…"
            onSuccess={() => setOpen(false)}
            submit={(form) =>
              client.PUT("/api/v1/users/{handle}/follows", {
                params: { path: { handle: profile.handle! } },
                body: all
                  ? { all: true }
                  : { tracks: form.getAll("tracks").map(String) },
              })
            }
          >
            <label>
              <input
                type="radio"
                name="scope"
                checked={all}
                onChange={() => setAll(true)}
              />
              <span>
                All tracks<small>Including tracks they start later</small>
              </span>
            </label>
            <label>
              <input
                type="radio"
                name="scope"
                checked={!all}
                onChange={() => setAll(false)}
              />
              <span>
                Only selected tracks
                <small>We’ll ask before adding new ones</small>
              </span>
            </label>
            <div hidden={all}>
              {tracks.map((t) => (
                <label key={t.id}>
                  <input
                    type="checkbox"
                    name="tracks"
                    value={t.id}
                    defaultChecked={
                      !!profile.follow?.all || selected.includes(t)
                    }
                  />
                  <span>{t.title}</span>
                  <small>{t.status}</small>
                </label>
              ))}
            </div>
            <Button type="submit" variant="primary">
              Save
            </Button>
          </ApiForm>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
