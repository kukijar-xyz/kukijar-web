import { createHash, randomBytes } from "node:crypto";
import type { ActionFunctionArgs } from "react-router";
import { checkOrigin, viewer } from "../api/http.server";
import { authorProperties, capture, posthogConfig } from "../analytics.server";

const salt = randomBytes(32);

function visitor(request: Request) {
  const ip =
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0] ||
    "";
  const day = new Date().toISOString().slice(0, 10);
  const hash = createHash("sha256")
    .update(salt)
    .update([day, ip, request.headers.get("user-agent")].join("|"))
    .digest("hex");
  return "visitor_" + hash.slice(0, 24);
}

export async function action({
  request,
  params,
}: Pick<ActionFunctionArgs, "request" | "params">) {
  checkOrigin(request);
  const id = params.id;
  const track = request.headers.get("X-Track-ID");
  const valid = /^[A-Za-z0-9_-]{1,100}$/;
  if (
    request.method !== "POST" ||
    !id ||
    !valid.test(id) ||
    !track ||
    !valid.test(track)
  ) {
    return new Response(null, { status: 400 });
  }

  if (posthogConfig()) {
    const me = await viewer(request);
    const props = {
      kuki_id: id,
      track_id: track,
      ...authorProperties(request),
    };
    if (me?.id) {
      capture(me.id, "kuki_opened", props);
    } else {
      capture(visitor(request), "kuki_opened", {
        ...props,
        $process_person_profile: false,
      });
    }
  }

  return new Response(null, { status: 204 });
}
