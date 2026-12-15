import { Buffer } from "node:buffer";
import { ulid } from "ulid";

// Stateful local examples, separate from the deterministic browser-test responses.
export function createDemo({ person, author, track, post, drafts }) {
  const tracks = [track];
  const roadmap = {
    version: 1,
    club: false,
    steps: [
      {
        id: "step-1",
        position: 1,
        title: "Understand continuous maps",
        body_md: "Start with **one example** and explain it in your own words.",
        body_html:
          "<p>Start with <strong>one example</strong> and explain it in your own words.</p>",
        checked_at: null,
        kukis: [post],
      },
      {
        id: "step-2",
        position: 2,
        title: "Explore connected spaces",
        body_md: "",
        body_html: "",
        checked_at: null,
        kukis: [],
      },
    ],
  };
  const roadmaps = new Map([[track.id, roadmap]]);
  const initialContent = {
    v: 1,
    title: "What makes a map continuous?",
    chunks: [
      {
        id: "chunk-demo",
        blocks: [
          {
            type: "text",
            md: "A continuous map can stretch a shape without tearing it. **Try drawing one.**",
          },
        ],
      },
    ],
  };
  drafts.set(ulid(), {
    id: "",
    track_id: track.id,
    content: initialContent,
    revision: 1,
    status: "editing",
  });
  for (const [id, draft] of drafts) {
    draft.id = id;
  }
  const orkan = {
    handle: "orkan",
    name: "Orkan",
    color: "violet",
    bio: "ML infra engineer. Learning inference engineering in public.",
  };
  const inference = {
    id: "inference",
    slug: "inference",
    short_title: "Inference Eng.",
    title: "Learning Inference Engineering",
    owner: orkan,
    status: "active",
  };
  const measure = {
    id: "measure",
    slug: "measure-theory",
    short_title: "Measure theory",
    title: "Learning measure theory",
    owner: author,
    status: "active",
  };
  const cuda = {
    id: "cuda",
    slug: "cuda",
    title: "Profiling CUDA kernels",
    owner: orkan,
    status: "active",
  };
  const records = {
    id: "records",
    slug: "ottoman-records",
    short_title: "Ottoman records",
    title: "Reading Ottoman court records",
    owner: { handle: "amira", name: "Amira Haddad", color: "orange" },
    status: "active",
  };
  const topicName = "Inference engineering";
  const discovery = [
    {
      id: "quantizing",
      slug: "quantizing",
      title: "Quantizing models on a budget",
      owner: {
        handle: "mei",
        name: "Mei Wong",
        color: "teal",
        bio: "Running inference on one small GPU and writing down what breaks.",
      },
      topics: ["Quantization", topicName],
      status: "active",
      posts: 23,
      saves_total: 88,
      network: 3,
      network_name: "Lena Park",
      latest_html: "<p>AWQ vs GPTQ on a 7B: what actually changed</p>",
      weeks: "111111111111",
    },
    {
      ...inference,
      topics: [topicName, "LLM serving in production", "GPU memory management"],
      posts: 12,
      saves_total: 41,
      latest_html: "<p>KV cache was eating my GPU memory</p>",
      weeks: "110111011111",
    },
    {
      id: "triton",
      slug: "triton",
      title: "Writing Triton kernels",
      owner: { handle: "sam", name: "Sam Adeyemi", color: "orange" },
      topics: ["GPU programming"],
      status: "active",
      posts: 9,
      saves_total: 30,
      network: 1,
      network_name: "Dev Raman",
      latest_html:
        "<p>My fused softmax is slower than PyTorch. Here is why.</p>",
      weeks: "001101110111",
    },
    {
      id: "speculative",
      slug: "speculative",
      title: "Speculative decoding from scratch",
      owner: { handle: "ana", name: "Ana Kovač", color: "blue" },
      topics: [topicName],
      status: "paused",
      posts: 5,
      saves_total: 12,
      latest_html: "<p>Draft model acceptance rate, measured</p>",
      weeks: "000000110111",
    },
  ].map(({ weeks, ...item }) => ({
    ...item,
    activity: {
      weeks: Array.from(weeks, (week) => week === "1"),
      active: weeks.split("1").length - 1,
    },
  }));
  const otherTracks = [
    inference,
    measure,
    records,
    cuda,
    ...discovery.filter((t) => t.id !== inference.id),
  ];
  const followed = new Set([inference.id, measure.id, records.id]);
  let showPrompt = true;
  const posts = new Map([
    [
      post.id,
      {
        ...post,
        author: person,
        own: true,
        step_id: "step-1",
        chunks: [
          { position: 1, html: post.html, content: initialContent.chunks[0] },
        ],
      },
    ],
  ]);
  for (const [topic, title, hours, html] of [
    [
      inference,
      "Paged attention fixed my KV cache OOMs",
      2,
      '<p>KV cache was eating most of my GPU memory at batch 32. Switching to <strong>paged attention</strong> in vLLM and lowering <code>max_num_seqs</code> fixed the OOMs.</p><div class="code" data-lang="python"><pre class="chroma" tabindex="0"><code>llm = <span class="nc">LLM</span>(\n    max_num_seqs=<span class="mi">64</span>,\n    gpu_memory_utilization=<span class="mf">0.90</span>,\n)</code></pre></div>',
    ],
    [
      measure,
      "",
      5,
      "<p>Finally see why we need <strong>measure theory</strong>: Riemann can’t integrate the indicator of the rationals on [0, 1], Lebesgue can, and it’s simply 0.</p>",
    ],
  ]) {
    posts.set(topic.id, {
      ...post,
      id: topic.id,
      title,
      author: topic.owner,
      number: 12,
      total: 12,
      read_minutes: 3,
      track: topic,
      html,
      chunks: [{ position: 1, html }],
      share_url: "/p/" + topic.id,
      created_at: new Date(Date.now() - hours * 3600000).toISOString(),
      reactions:
        topic === inference
          ? {
              mine: "sweet",
              summary: "Mostly sweet",
              top: [
                { id: "sweet", emoji: "🍪" },
                { id: "insight", emoji: "💡" },
                { id: "dope", emoji: "🔥" },
              ],
            }
          : { ...post.reactions },
    });
  }
  const thread = posts.get(inference.id);
  thread.chunks[0].html = thread.html.replace(
    'max_num_seqs=<span class="mi">64</span>,\n    gpu_memory_utilization=<span class="mf">0.90</span>,',
    'model=<span class="s">"meta-llama/Llama-3.1-8B"</span>,\n    max_num_seqs=<span class="mi">64</span>,',
  );
  thread.chunks.push(
    {
      position: 2,
      html: "<p>Why it helped, in short:</p><ul><li>The old setup reserved a full block per sequence, mostly unused.</li><li>Paged attention hands out <strong>small blocks on demand</strong>, like virtual memory.</li></ul>",
    },
    {
      position: 3,
      html: "<p><strong>Mistake I made:</strong> I first raised <code>gpu_memory_utilization</code> to 0.98. It crashed the moment a second process touched the GPU.</p>",
    },
  );
  const read = {
    slug: "thinking-in-systems",
    title: "Thinking in Systems",
    authors: "Donella H. Meadows",
    starts_on: "2026-12-01",
    ends_on: "2027-02-01",
    pace_days: 7,
    cap: 8,
    members: 3,
    current: 1,
    chapters: 1,
    state: "host",
    host: person,
    track,
    question: "What would you like to understand?",
    chapter_list: [
      {
        id: "chapter-1",
        n: 1,
        title: "The Basics",
        opens_on: "2026-12-01",
        open: true,
        kukis: 1,
        readers: 3,
      },
    ],
    people: [{ ...person, user_id: person.id, track, host: true }],
    requests: [],
  };
  const invites = [
    {
      code: "sample",
      state: "valid",
      for_name: "Devin",
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
      note: "Your notes on Byzantine coins are exactly what this place is for. Start a track!",
    },
    {
      code: "joined",
      state: "used",
      joined: author,
      used_at: new Date(Date.now() - 86400000).toISOString(),
    },
    { code: "old", state: "expired", created_at: "2026-10-02T12:00:00Z" },
  ];
  const images = new Map();
  const imageUrls = (chunks) =>
    Object.fromEntries(
      chunks
        .flatMap((chunk) => chunk.blocks)
        .filter((b) => images.has(b.image_id))
        .map((b) => [b.image_id, "/media/demo/" + b.image_id]),
    );

  const escape = (text = "") =>
    text.replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const renderChunks = (content) =>
    content.chunks.map((chunk, index) => ({
      position: index + 1,
      content: chunk,
      html: chunk.blocks
        .map((block) => {
          if (block.type === "picture" && images.has(block.image_id)) {
            return `<img src="/media/demo/${block.image_id}" alt="${escape(block.alt)}">`;
          }
          if (block.type === "formula") {
            return `<div class="math display">${escape(block.tex)}</div>`;
          }
          if (block.type === "diagram" || block.type === "code") {
            const lang = block.type === "diagram" ? "mermaid" : block.lang;
            return `<div class="code" data-lang="${escape(lang)}"><pre><code>${escape(block.text)}</code></pre></div>`;
          }
          return `<p>${escape(block.md || block.text || "")}</p>`;
        })
        .join(""),
    }));
  return async ({ req, res, path, url, raw, bytes, json, signed }) => {
    const method = req.method;
    const body =
      raw && req.headers["content-type"]?.includes("application/json")
        ? JSON.parse(raw)
        : {};
    if (path.startsWith("/media/demo/")) {
      const image = images.get(path.split("/").pop());
      if (!image) {
        json({ error: { message: "Picture not found" } }, 404);
        return true;
      }
      res.writeHead(200, {
        "content-type": image.type,
        "cache-control": "no-store",
      });
      res.end(image.bytes);
      return true;
    }
    if (path === "/api/v1/images" && method === "POST" && signed) {
      const form = await new Request("http://127.0.0.1/upload", {
        method: "POST",
        headers: { "content-type": req.headers["content-type"] },
        body: bytes,
      }).formData();
      const file = form.get("image");
      if (!file || typeof file === "string") {
        json({ error: { message: "Choose a picture." } }, 422);
        return true;
      }
      const id = ulid();
      images.set(id, {
        type: file.type,
        bytes: Buffer.from(await file.arrayBuffer()),
      });
      json({ id, url: `/media/demo/${id}` }, 201);
      return true;
    }
    if (method !== "GET" && !signed) {
      return false;
    }
    const following = otherTracks.filter((t) => followed.has(t.id));
    if (path === "/api/v1/follow-prompts/cuda" && method === "POST") {
      showPrompt = false;
      if (body.add) {
        followed.add(cuda.id);
      }
      json({});
      return true;
    }
    const follow = otherTracks.find(
      (t) => path === "/api/v1/tracks/" + t.id + "/follow",
    );
    if (follow) {
      if (method === "PUT") {
        followed.add(follow.id);
      }
      if (method === "DELETE") {
        followed.delete(follow.id);
      }
      json({});
      return true;
    }
    for (const topic of otherTracks) {
      const profile = "/api/v1/users/" + topic.owner.handle;
      if (path === profile) {
        json({
          ...topic.owner,
          is_me: false,
          tracks: otherTracks.filter((t) => t.owner === topic.owner),
          follow: { all: false, tracks: [...followed] },
        });
        return true;
      }
      if (path === profile + "/tracks/" + topic.slug) {
        json({
          track: topic,
          owner: topic.owner,
          is_owner: false,
          following: followed.has(topic.id),
          items: [...posts.values()].filter(
            (p) => p.track.id === topic.id && !p.deleted,
          ),
        });
        return true;
      }
    }
    if (path === "/api/v1/me/following") {
      json({ tracks: following });
      return true;
    }
    if (path === "/api/v1/users/ada") {
      json({
        ...person,
        bio: person.bio || "Learning in public.",
        is_me: signed,
        tracks,
        follow: { all: false, tracks: [] },
      });
      return true;
    }
    if (
      ["/api/v1/feed", "/api/v1/feed/public", "/api/v1/me/saved"].includes(path)
    ) {
      const filter = url.searchParams.get("track");
      const items = [...posts.values()]
        .filter((p) => {
          if (p.deleted) {
            return false;
          }
          if (path === "/api/v1/me/saved") {
            return p.saved;
          }
          if (path === "/api/v1/feed/public") {
            return true;
          }
          return filter
            ? p.track.id === filter
            : p.own || followed.has(p.track.id);
        })
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
      json({
        items,
        following,
        prompts:
          showPrompt && !filter && path === "/api/v1/feed"
            ? [{ track: cuda, owner: orkan }]
            : [],
      });
      return true;
    }
    const postMatch = path.match(
      /^\/api\/v1\/posts\/([^/]+)(?:\/(save|reaction|restore))?$/,
    );
    if (postMatch && posts.has(postMatch[1])) {
      const item = posts.get(postMatch[1]);
      if (method === "PUT" && !postMatch[2]) {
        if (!item.own) {
          json(
            { error: { message: "Only the author can edit this kuki." } },
            403,
          );
          return true;
        }
        const chunks = renderChunks(body.content);
        Object.assign(item, {
          chunks,
          html: chunks[0]?.html,
          image_urls: imageUrls(body.content.chunks),
          title: body.content.title,
          step_id: body.content.step_id,
          folded: false,
          updated_at: new Date().toISOString(),
        });
        json({ id: item.id });
        return true;
      }
      if (postMatch[2] === "save") {
        item.saved = method === "PUT";
      }
      if (postMatch[2] === "reaction") {
        item.reactions.mine = method === "DELETE" ? null : body.kind;
      }
      if (postMatch[2] === "restore") {
        item.deleted = false;
      }
      if (method === "DELETE" && !postMatch[2]) {
        item.deleted = true;
      }
      json({ ...item, following: followed.has(item.track.id) });
      return true;
    }
    const draftMatch = path.match(
      /^\/api\/v1\/drafts\/([^/]+)(?:\/(post|discard|restore))?$/,
    );
    if (draftMatch) {
      const id = draftMatch[1];
      const draft = drafts.get(id);
      if (draft?.status === "discarded") {
        json(
          { error: { code: "gone", message: "This draft was discarded." } },
          410,
        );
        return true;
      }
      if (method === "DELETE" && draft) {
        draft.status = "trashed";
        json({});
        return true;
      }
      if (draftMatch[2] === "restore" && draft) {
        draft.status = "editing";
        json({});
        return true;
      }
      if (draftMatch[2] === "discard") {
        drafts.set(id, { ...draft, status: "discarded" });
        json({});
        return true;
      }
      if (method === "GET" && draft?.status === "trashed") {
        json(
          { error: { code: "not_found", message: "Draft is in the trash." } },
          404,
        );
        return true;
      }
      if (signed && method === "GET" && draft?.status === "editing") {
        json({ ...draft, image_urls: imageUrls(draft.content.chunks) });
        return true;
      }
      if (
        draftMatch[2] === "post" &&
        draft &&
        body.revision === draft.revision
      ) {
        const postId = ulid();
        const chunks = renderChunks(draft.content);
        const item = {
          ...post,
          id: postId,
          share_url: "/p/" + postId,
          reactions: { top: [], mine: null },
          author: person,
          own: true,
          image_urls: imageUrls(draft.content.chunks),
          title: draft.content.title,
          step_id: draft.content.step_id,
          track: tracks.find((t) => t.id === draft.track_id) || track,
          chunks,
          html: chunks[0]?.html || "",
          created_at: new Date().toISOString(),
          saved: false,
        };
        posts.set(postId, item);
        Object.assign(draft, { status: "posted", post_id: postId });
        json({ id: postId }, 201);
        return true;
      }
    }
    if (path === "/api/v1/tracks" && method === "POST") {
      let slug = body.slug || "track";
      if (!body.slug) {
        let suffix = 2;
        while (tracks.some((t) => t.slug === slug)) {
          slug = "track-" + suffix++;
        }
      }
      if (tracks.some((t) => t.slug === slug)) {
        json(
          {
            error: {
              code: "invalid",
              field: "slug",
              message: "This link is already taken.",
            },
          },
          422,
        );
        return true;
      }
      const item = { ...body, slug, id: ulid(), status: "active" };
      tracks.push(item);
      json(item, 201);
      return true;
    }
    const check = path.match(
      /^\/api\/v1\/tracks\/([^/]+)\/roadmap\/steps\/([^/]+)\/check$/,
    );
    if (check) {
      const step = roadmaps.get(check[1])?.steps.find((s) => s.id === check[2]);
      if (!step) {
        json({ error: { message: "Step not found." } }, 404);
        return true;
      }
      step.checked_at = method === "PUT" ? new Date().toISOString() : null;
      json({});
      return true;
    }
    const trackMatch = path.match(
      /^\/api\/v1\/tracks\/([^/]+)(?:\/(roadmap|steps|status|followers))?$/,
    );
    if (trackMatch) {
      const item = tracks.find((t) => t.id === trackMatch[1]);
      const plan = roadmaps.get(trackMatch[1]);
      if (item && !trackMatch[2] && method === "PUT") {
        Object.assign(item, body);
        json(item);
        return true;
      }
      if (trackMatch[2] === "status" && item) {
        item.status = body.status;
        json(item);
        return true;
      }
      if (trackMatch[2] === "steps") {
        json({ club: false, selected: "", steps: plan?.steps || [] });
        return true;
      }
      if (trackMatch[2] === "roadmap") {
        if (method === "PUT") {
          const steps = body.steps.map((step, i) => {
            const original = plan?.steps.find((s) => s.id === step.id);
            return {
              ...original,
              ...step,
              id: step.id || ulid(),
              position: i + 1,
              body_html:
                original?.body_md === step.body_md
                  ? original.body_html
                  : "<p>" + escape(step.body_md) + "</p>",
            };
          });
          roadmaps.set(trackMatch[1], {
            version: (plan?.version ?? 0) + 1,
            steps,
          });
        } else if (method === "DELETE") {
          roadmaps.delete(trackMatch[1]);
          for (const p of posts.values()) {
            if (p.track.id === trackMatch[1]) {
              p.step_id = "";
            }
          }
        }
        json(roadmaps.get(trackMatch[1]) ?? {});
        return true;
      }
      if (trackMatch[2] === "followers") {
        json({
          total: 2,
          all_tracks: 1,
          people: [
            {
              ...author,
              all_tracks: true,
              followed_at: "2026-12-01T12:00:00Z",
            },
            {
              ...orkan,
              all_tracks: false,
              followed_at: "2026-11-26T12:00:00Z",
            },
          ],
        });
        return true;
      }
    }
    if (/^\/api\/v1\/users\/[^/]+\/tracks\/[^/]+\/roadmap$/.test(path)) {
      const item = tracks.find((t) => t.slug === path.split("/").at(-2));
      const plan = roadmaps.get(item?.id);
      if (!plan) {
        json({ error: { message: "No roadmap yet." } }, 404);
        return true;
      }
      json({
        ...plan,
        steps: plan.steps.map((step) => ({
          ...step,
          kukis: [...posts.values()].filter(
            (p) =>
              !p.deleted && p.track.id === item.id && p.step_id === step.id,
          ),
        })),
      });
      return true;
    }
    if (/^\/api\/v1\/users\/ada\/tracks\/[^/]+$/.test(path)) {
      const item = tracks.find((t) => t.slug === path.split("/").pop());
      if (item) {
        json({
          track: item,
          owner: person,
          is_owner: signed,
          followers: signed ? 2 : null,
          following: false,
          items: [...posts.values()].filter(
            (p) => !p.deleted && p.track.id === item.id,
          ),
        });
        return true;
      }
    }
    if (path === "/api/v1/reads") {
      if (method === "GET") {
        json({ soon: [], underway: [read] });
      } else {
        json(
          {
            error: {
              code: "invalid",
              message:
                "Creating a read is not mocked yet; open the sample read instead.",
            },
          },
          422,
        );
      }
      return true;
    }
    if (path === "/api/v1/reads/thinking-in-systems") {
      json(read);
      return true;
    }
    if (path === "/api/v1/reads/thinking-in-systems/chapters/1") {
      json({
        read,
        chapter: read.chapter_list[0],
        items: [...posts.values()].filter(
          (p) => p.track.id === track.id && !p.deleted,
        ),
        step_id: "step-1",
      });
      return true;
    }
    if (path === "/api/v1/me/slop-reasons") {
      json({ posts: [] });
      return true;
    }
    if (path === "/api/v1/notifications" && method === "GET") {
      json({
        items: [
          {
            id: "notice-1",
            kind: "reaction",
            actors: [author],
            post_id: post.id,
            post_html: post.html,
            track,
            reactions: post.reactions,
            at: new Date().toISOString(),
          },
        ],
        settings: { reactions: true, follows: true, new_tracks: true },
      });
      return true;
    }
    if (path === "/api/v1/explore") {
      const sort = url.searchParams.get("sort") || "consistent";
      const slug = url.searchParams.get("topic");
      const topic = slug
        ? { slug, name: slug === "inference-engineering" ? topicName : slug }
        : null;
      const items = discovery.filter(
        (t) => !topic || t.topics.includes(topic.name),
      );
      if (sort === "new") {
        items.reverse();
      }
      if (sort === "network") {
        items.sort((a, b) => (b.network ?? 0) - (a.network ?? 0));
      }
      if (sort === "saved") {
        items.sort((a, b) => b.saves_total - a.saves_total);
      }
      json({
        sort,
        topic,
        tracks: items.map((t) => ({
          ...t,
          following: signed && followed.has(t.id),
          network: signed ? t.network : 0,
        })),
      });
      return true;
    }
    if (path === "/api/v1/search") {
      const q = (url.searchParams.get("q") || "").trim().toLowerCase();
      const type = url.searchParams.get("type");
      const matches = (...values) =>
        q && values.some((value) => value?.toLowerCase().includes(q));
      const topics = [
        { slug: "inference-engineering", name: topicName, learners: 14 },
      ];
      const catalog = [
        ...discovery.toSorted(
          (a, b) => Number(matches(b.title)) - Number(matches(a.title)),
        ),
        measure,
        records,
        cuda,
        ...tracks.map((t) => ({ ...t, owner: person, mine: true })),
      ];
      const people = new Map(catalog.map((t) => [t.owner.handle, t.owner]));
      const results = {
        tracks: catalog
          .filter((t) => matches(t.title, ...(t.topics ?? [])))
          .map((t) => ({
            ...t,
            posts: t.posts ?? 0,
            following: followed.has(t.id),
          })),
        people: [...people.values()]
          .filter((p) => matches(p.name, p.handle, p.bio))
          .map((p) => ({
            ...p,
            tracks: catalog.filter((t) => t.owner.handle === p.handle).length,
          })),
        topics: topics.filter((t) => matches(t.name)),
        kukis: [...posts.values()]
          .filter((p) => !p.deleted && matches(p.title, p.track.title, p.html))
          .map((p) => ({ ...p, position: 1 })),
        suggest: topics,
      };
      json(type ? { [type]: results[type] ?? [], suggest: topics } : results);
      return true;
    }
    if (path.startsWith("/api/v1/slugs/")) {
      json({
        available: !tracks.some((t) => t.slug === path.split("/").pop()),
      });
      return true;
    }
    if (path.startsWith("/api/v1/handles/")) {
      json({ available: true });
      return true;
    }
    const origin = process.env.APP_URL || "http://127.0.0.1:5173";
    const link = (item) => ({ ...item, url: origin + "/invite/" + item.code });
    if (path === "/api/v1/invites") {
      const left = 3 - invites.filter((i) => i.state === "valid").length;
      if (method === "POST") {
        if (!left) {
          json({ error: { message: "No invites left." } }, 403);
          return true;
        }
        const item = {
          ...body,
          code: ulid(),
          state: "valid",
          created_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
        };
        invites.unshift(item);
        json(link(item), 201);
      } else {
        json({ left, probation: false, invites: invites.map(link) });
      }
      return true;
    }
    const invite = path.match(/^\/api\/v1\/invites\/([^/]+)(\/accept)?$/);
    if (invite) {
      const item = invites.find((i) => i.code === invite[1]);
      if (!item) {
        json({ error: { message: "Invite not found." } }, 404);
        return true;
      }
      if (method === "DELETE") {
        item.state = "cancelled";
      }
      if (method === "POST" && invite[2]) {
        item.state = "used";
        item.joined = person;
        item.used_at = new Date().toISOString();
      }
      const { code, state, note, expires_at } = item;
      json({
        code,
        state,
        note,
        expires_at,
        inviter: code === "sample" ? author : person,
      });
      return true;
    }
    return false;
  };
}
