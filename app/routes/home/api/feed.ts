import { client } from "../../../api/client";
import type { PostCardData, Schema } from "../../../api/types";

export type Feed = {
  items?: PostCardData[];
  next?: string;
  following?: Schema<"FollowedTrack">[];
  prompts?: { track?: Schema<"TrackRef">; owner?: Schema<"Person"> }[];
};

export async function fetchOlder(
  signedIn: boolean,
  search: string,
  cursor: string,
) {
  const q = new URLSearchParams(search);
  let feed: Feed | undefined;
  if (signedIn) {
    ({ data: feed } = await client.GET("/api/v1/feed", {
      params: { query: { track: q.get("track") || undefined, cursor } },
    }));
  } else {
    ({ data: feed } = await client.GET("/api/v1/feed/public", {
      params: { query: { topic: q.get("topic") || undefined, cursor } },
    }));
  }

  return feed!;
}
