import { clubId, personId } from "./api/event-context";
import { matchPath } from "react-router";
import {
  authorProperties,
  eventId,
  capture,
  posthogConfig,
} from "./analytics.server";
import { api, viewer } from "./api/http.server";
import type { Me, Schema } from "./api/types";

type Mutation = {
  request: Request;
  response: Response;
  params: Record<string, string | undefined>;
};

async function published({ request, response, params }: Mutation, me: Me) {
  if (response.status === 429) {
    capture(me.id, "rate_limited", { limit: me.standing?.posts_limit });
    return;
  }

  const { id, track_id, kukis_count, club } = await response.json();
  if (!id) {
    return;
  }

  // A publish response contains only the post ID. Keep the event if the draft is unavailable.
  let draft: Schema<"Draft"> | undefined;
  if (params.draft) {
    const result = await api(request)
      .GET("/api/v1/drafts/{id}", {
        params: { path: { id: params.draft } },
      })
      .catch(() => undefined);
    draft = result?.data;
  }

  let clubTrack = club;
  if (clubTrack === undefined && request.headers.has("X-Club-Track")) {
    clubTrack = request.headers.get("X-Club-Track") === "true";
  }

  let update;
  if (typeof kukis_count === "number") {
    update = { kukis_count };
  }

  const chunks = draft?.content?.chunks?.filter(
    (chunk) => chunk.blocks?.length,
  );
  const blocks = chunks?.flatMap((chunk) =>
    chunk.blocks.map((block) => block.type),
  );
  capture(me.id, "kuki_posted", {
    kuki_id: id,
    track_id: track_id || draft?.track_id,
    club: clubTrack,
    $set: update,
    chunk_count: chunks?.length,
    has_code: blocks?.includes("code"),
    has_image: blocks?.includes("picture"),
    has_math: blocks?.includes("formula"),
    has_diagram: blocks?.includes("diagram"),
  });
}

async function followed({ request, response, params }: Mutation, me: Me) {
  const state: Schema<"FollowState"> = await response.json();
  const count = state.tracks?.length || 0;
  let mode = "none";
  if (state.all) {
    mode = "all";
  } else if (count) {
    mode = "selected";
  }

  let event = "follow_changed";
  if (mode !== "none" && request.headers.get("X-Was-Following") === "false") {
    event = "follow_created";
  }

  capture(me.id, event, {
    ...authorProperties(request),
    author_handle: params.handle,
    mode,
    track_count: count,
  });
}

function clubProperties({ request, params }: Mutation) {
  return { club_id: eventId(request, "X-Club-ID"), club_slug: params.slug };
}

type Handler = (mutation: Mutation, me: Me) => void | Promise<void>;

// Only observe confirmed API results. The proxy owns forwarding and returns the original body.
const events: Record<string, Handler> = {
  "POST /reads/:slug/requests/:user/approve": (mutation, member) =>
    capture(member.id, "read_joined", clubProperties(mutation)),
  "DELETE /reads/:slug/members/:user": (mutation, member) =>
    capture(member.id, "read_left", {
      ...clubProperties(mutation),
      removed: true,
    }),
  "POST /drafts/:draft/post": published,
  "POST /posts": published,
  "PUT /posts/:id/save": async ({ request, params, response }, me) => {
    const { author_id } = await response.json();
    const author = authorProperties(request);
    capture(me.id, "kuki_saved", {
      kuki_id: params.id,
      ...author,
      author_id: author_id || author.author_id,
    });
  },
  "PUT /posts/:id/reaction": async ({ request, params, response }, me) => {
    const { mine: kind, author_id } = await response.json();
    const author = authorProperties(request);
    const props = {
      ...author,
      author_id: author_id || author.author_id,
      kuki_id: params.id,
      kind,
      reactor_trust_bucket: me.standing?.trust,
    };
    capture(me.id, "reaction_added", props);
    if (kind === "slop") {
      capture(me.id, "slop_flagged", props);
    }
  },
  "DELETE /posts/:id/reaction": ({ params }, me) =>
    capture(me.id, "reaction_removed", { kuki_id: params.id }),
  "POST /tracks": async ({ response }, me) => {
    const track: Schema<"TrackDetail"> = await response.json();
    capture(me.id, "track_created", {
      track_id: track.id,
      topics: track.topics,
    });
  },
  "PUT /tracks/:id/follow": ({ params, request }, me) =>
    capture(me.id, "follow_created", {
      ...authorProperties(request),
      track_id: params.id,
      mode: "selected",
    }),
  "DELETE /tracks/:id/follow": ({ params, request }, me) =>
    capture(me.id, "follow_changed", {
      ...authorProperties(request),
      track_id: params.id,
      following: false,
    }),
  "PUT /users/:handle/follows": followed,
  "POST /follow-prompts/:id": ({ params, request }, me) => {
    if (request.headers.get("X-Adding-Track") === "true") {
      capture(me.id, "follow_changed", {
        ...authorProperties(request),
        track_id: params.id,
        mode: "selected",
      });
    }
  },
  "POST /invites": async ({ response }, me) => {
    const invite: Schema<"Invite"> = await response.json();
    capture(me.id, "invite_created", { has_note: !!invite.note?.trim() });
  },
  "POST /invites/:code/accept": ({ request }, me) => {
    const inviter_id =
      personId(me.invited_by) || eventId(request, "X-Inviter-ID");
    capture(me.id, "invite_accepted", {
      inviter_id,
      inviter_handle: me.invited_by?.handle,
      $set: { inviter_id, probation: false },
    });
  },
  "POST /reads": async ({ response }, me) => {
    const read: Schema<"ReadPage"> = await response.json();
    capture(me.id, "read_started", {
      club_id: clubId(read),
      club_slug: read.slug,
      chapters: read.chapters,
      pace_days: read.pace_days,
    });
  },
  "POST /reads/:slug/requests": (mutation, me) =>
    capture(me.id, "read_join_requested", clubProperties(mutation)),
  "POST /reads/:slug/leave": (mutation, me) =>
    capture(me.id, "read_left", {
      ...clubProperties(mutation),
      removed: false,
    }),
  "POST /reads/:slug/end": (mutation, me) =>
    capture(me.id, "read_ended", { ...clubProperties(mutation), early: true }),
};

export async function recordMutation(original: Request, upstream: Response) {
  if (
    original.method === "GET" ||
    original.method === "HEAD" ||
    !posthogConfig()
  ) {
    return;
  }
  const path = new URL(original.url).pathname.slice("/api/v1".length);

  if (!upstream.ok && upstream.status !== 429) {
    return;
  }

  if (original.method === "POST" && path === "/me" && upstream.status === 201) {
    const me: Me = await upstream.clone().json();
    capture(me.id, "signed_up", {
      provider: me.provider,
      $set: { handle: me.handle },
    });
    return;
  }

  for (const [route, handle] of Object.entries(events)) {
    const [method, pattern] = route.split(" ");
    if (method !== original.method || (!upstream.ok && handle !== published)) {
      continue;
    }
    const match = matchPath(pattern, path);
    if (!match) {
      continue;
    }

    // Clone before the proxy hands off the stream. Navigation may cancel the original signal.
    const response = upstream.clone();
    const request = new Request(original.url, { headers: original.headers });
    // Approval and removal affect the member identified by the route, not the host.
    let actor: Me | null;
    if (match.params.user) {
      actor = { id: match.params.user };
    } else {
      actor = await viewer(request);
    }
    if (actor?.id) {
      await handle({ request, response, params: match.params }, actor);
    }
    return;
  }
}
