import { Marked } from "marked";
import { ulid } from "ulid";
import { createComments } from "./comments.mjs";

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
        id: "user-orkan",
        handle: "orkan",
        name: "Orkan",
        color: "violet",
        bio: "Learning how LLMs get served in production. Benchmarks, configs, and the mistakes that cost me a weekend.",
    };

    const inference = {
        id: "inference",
        slug: "inference",
        description:
            "Serving LLMs fast and cheap: batching, KV cache, quantization. Started September.",
        title: "Learning Inference Engineering",
        topics: ["Inference engineering", "LLM serving in production", "GPU memory management"],
        owner: orkan,
        status: "active",
    };

    const measure = {
        id: "measure",
        slug: "measure-theory",
        title: "Learning measure theory",
        owner: author,
        status: "active",
    };

    const cuda = {
        id: "cuda",
        slug: "cuda",
        title: "Profiling CUDA kernels",
        topics: ["GPU programming"],
        owner: orkan,
        status: "active",
    };

    const records = {
        id: "records",
        slug: "ottoman-records",
        title: "Reading Ottoman court records",
        owner: {
            id: "user-amira",
            handle: "amira",
            name: "Amira Haddad",
            color: "orange",
        },
        status: "active",
    };

    const topicName = "Inference engineering";

    const discovery = [
        {
            id: "quantizing",
            slug: "quantizing",
            title: "Quantizing models on a budget",
            owner: {
                id: "user-mei",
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
            owner: {
                id: "user-sam",
                handle: "sam",
                name: "Sam Adeyemi",
                color: "orange",
            },
            topics: ["GPU programming"],
            status: "active",
            posts: 9,
            saves_total: 30,
            network: 1,
            network_name: "Dev Raman",
            latest_html: "<p>My fused softmax is slower than PyTorch. Here is why.</p>",
            weeks: "001101110111",
        },
        {
            id: "speculative",
            slug: "speculative",
            title: "Speculative decoding from scratch",
            owner: {
                id: "user-ana",
                handle: "ana",
                name: "Ana Kovač",
                color: "blue",
            },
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
        {
            id: "go-concurrency",
            slug: "go-concurrency",
            owner: orkan,
            title: "Go concurrency patterns",
            topics: ["Go"],
            status: "completed",
        },
        {
            id: "reading-ddia",
            slug: "reading-ddia",
            owner: orkan,
            title: "Reading DDIA",
            topics: ["Distributed systems", "Databases"],
            status: "paused",
            club: true,
        },
        ...discovery.filter((t) => t.id !== inference.id),
    ];

    const followAll = new Set();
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
                chunks: [{ position: 1, html: post.html, content: initialContent.chunks[0] }],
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
            topic:
                topic === inference
                    ? {
                          slug: "inference-engineering",
                          name: "Inference Engineering",
                          others: 14,
                      }
                    : null,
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

    const ago = (hours) => new Date(Date.now() - hours * 3600000).toISOString();

    Object.assign(posts.get(measure.id), { saved: true, saved_at: ago(24) });

    const readers = [
        {
            ...discovery[0].owner,
            kind: "dope",
            at: ago(0.2),
            track_title: "Quantization",
        },
        {
            ...discovery[2].owner,
            kind: "sweet",
            at: ago(0.4),
            track_title: "GPU programming",
        },
        { ...author, kind: "insight", at: ago(0.67), track_title: "topology" },
        {
            ...discovery[3].owner,
            kind: "sweet",
            at: ago(1),
            track_title: "Speculative decoding",
        },
        {
            ...records.owner,
            kind: "learned",
            at: ago(1.2),
            track_title: "Ottoman court records",
        },
        {
            ...orkan,
            kind: "curious",
            at: ago(2),
            track_title: "Inference Engineering",
        },
    ];

    const foldedText =
        "10 topology tips every student needs to know this year. Number 7 will surprise you.";

    posts.set("folded", {
        ...posts.get(post.id),
        id: "folded",
        title: "",
        step_id: "",
        share_url: "/p/folded",
        folded: true,
        created_at: ago(3),
        html: "<p>" + foldedText + "</p>",
        chunks: [
            {
                position: 1,
                html: "<p>" + foldedText + "</p>",
                content: {
                    ...initialContent.chunks[0],
                    blocks: [{ type: "text", md: foldedText }],
                },
            },
        ],
    });

    const reasons = new Map([
        [
            "folded",
            [
                {
                    text: "It’s a list of tips with no examples of your own.",
                    at: ago(2),
                },
                {
                    text: "The first chunk is a teaser. Tell us what you learned instead.",
                    at: ago(1),
                },
            ],
        ],
        [post.id, [{ text: "Show the proof behind the drawing.", at: ago(5) }]],
    ]);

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

    const inferenceSteps = [
        "Tokens in, probabilities out",
        "Attention and Q/K/V, the code way",
        "Modern architectures and the cost of a model",
        "Prefill, decode and the KV cache",
        "The GPU mental model",
        "Continuous batching, PagedAttention and vLLM",
        "Read a whole engine: nano-vLLM",
        "Quantization",
        "Attention kernels and prefix caching",
        "Speculative decoding and Mixture-of-Experts",
        "Running inference in production",
        "Capstone: optimise a deployment against an SLO",
    ].map((title, i) => ({
        id: "inference-" + (i + 1),
        position: i + 1,
        title,
        checked_at: i < 5 ? ago(24 * (6 - i)) : null,
        body_html:
            i === 5
                ? "<ul><li>Static vs continuous batching</li><li>PagedAttention: the KV cache in fixed-size blocks, like memory pages</li><li>Build: run vllm serve with an 8B model and load-test it from 1 to 128 concurrent requests</li></ul>"
                : "",
    }));

    roadmaps.set(inference.id, {
        version: 1,
        club: false,
        steps: inferenceSteps,
    });

    thread.step_id = inferenceSteps[5].id;

    const offsetDate = (start, days) =>
        new Date(Date.parse(start) + days * 86400000).toISOString().slice(0, 10);

    const reads = [];

    function schedule(book, chapters) {
        book.chapters = chapters.length;
        book.ends_on = offsetDate(book.starts_on, book.pace_days * chapters.length);

        book.chapter_list = chapters.map(({ title, id }, index) => ({
            id: id || ulid(),
            n: index + 1,
            title,
            opens_on: offsetDate(book.starts_on, index * book.pace_days),
            open: book.ended || index < book.current,
        }));

        if (book.track) {
            roadmaps.set(book.track.id, {
                version: 1,
                club: true,
                steps: book.chapter_list.map((c) => ({
                    id: c.id,
                    title: c.title,
                    position: c.n,
                    open: c.open,
                    kukis: [],
                })),
            });
        }
    }

    function hostRead(details, chapters, trackName, topics = []) {
        const clubTrack = {
            id: ulid(),
            slug: details.slug,
            title: trackName,
            status: "active",
            topics,
        };

        tracks.push(clubTrack);

        const book = {
            id: ulid(),
            ...details,
            host: person,
            track: clubTrack,
            state: "host",
            members: 1,
            cap: 8,
            people: [{ ...person, user_id: person.id, track: clubTrack, host: true }],
            requests: [],
        };

        schedule(book, chapters);
        reads.push(book);

        return book;
    }

    const read = hostRead(
        {
            slug: "thinking-in-systems",
            title: "Thinking in Systems",
            authors: "Donella H. Meadows",
            starts_on: "2026-12-01",
            pace_days: 7,
            current: 3,
            question: "What would you like to understand?",
        },
        [
            "The Basics",
            "A Brief Visit to the Systems Zoo",
            "Why Systems Work So Well",
            "Why Systems Surprise Us",
            "System Traps and Opportunities",
            "Leverage Points",
            "Living in a World of Systems",
        ].map((title) => ({ title })),
        "Reading Thinking in Systems",
    );

    read.track.description = "My notes from the book club, one chapter at a time.";
    read.track.topics = ["Systems thinking", "Design"];

    const note =
        "A system is more than a list of parts. The connections between them change how the whole thing behaves.";

    posts.set("club-note", {
        ...post,
        id: "club-note",
        author: person,
        own: true,
        title: "Looking for feedback loops",
        html: "<p>" + note + "</p>",
        share_url: "/p/club-note",
        track: read.track,
        step_id: read.chapter_list[2].id,
        chunks: [
            {
                position: 1,
                html: "<p>" + note + "</p>",
                content: {
                    ...initialContent.chunks[0],
                    blocks: [{ type: "text", md: note }],
                },
            },
        ],
    });

    read.requests = [
        {
            ...author,
            user_id: author.id,
            at: "2026-12-14",
            answer: "I want to understand feedback loops in our team.",
            track_name: "Systems at work",
        },
        {
            ...orkan,
            user_id: orkan.id,
            at: "2026-12-15",
            again: true,
            answer: "I’ve caught up on the first three chapters.",
            track_name: "Systems notes",
        },
    ];

    const publicBook = {
        id: ulid(),
        slug: "designing-data-intensive-applications",
        title: "Designing Data-Intensive Applications",
        authors: "2nd edition · Martin Kleppmann and Chris Riccomini",
        host: author,
        starts_on: "2026-01-11",
        pace_days: 14,
        current: 6,
        members: 15,
        cap: 30,
        state: "none",
        question: "What do you want to get out of this book?",
    };

    schedule(
        publicBook,
        [
            "Trade-Offs in Data Systems Architecture",
            "Defining Nonfunctional Requirements",
            "Data Models and Query Languages",
            "Storage and Retrieval",
            "Encoding and Evolution",
            "Replication",
            "Sharding",
            "Transactions",
            "The Trouble with Distributed Systems",
            "Consistency and Consensus",
            "Batch Processing",
            "Stream Processing",
            "A Philosophy of Streaming",
            "The Future of Data Systems",
        ].map((title) => ({ title })),
    );

    reads.push(publicBook);

    const upcoming = {
        id: ulid(),
        slug: "crafting-interpreters",
        title: "Crafting Interpreters",
        authors: "Robert Nystrom",
        host: author,
        starts_on: offsetDate(ago(0), 7),
        pace_days: 7,
        current: 0,
        members: 12,
        cap: 30,
        state: "none",
        question: "What do you hope to build?",
    };

    schedule(
        upcoming,
        [
            "Introduction",
            "A Map of the Territory",
            "The Lox Language",
            "Scanning",
            "Representing Code",
            "Parsing Expressions",
        ].map((title) => ({ title })),
    );

    reads.push(upcoming);

    posts.set("replication-note", {
        ...post,
        id: "replication-note",
        share_url: "/p/replication-note",
        author,
        track: { id: "replication", title: "Reading DDIA", slug: "reading-ddia" },
        step_id: publicBook.chapter_list[5].id,
        title: "",
        html: "<p>Read-your-writes finally clicked. Route the write, then route your own read to the leader.</p>",
    });

    function summary(book, signed) {
        let state = "none";

        if (signed) {
            state = book.state;
        } else if (book.ended) {
            state = "closed";
        }

        return {
            id: book.id,
            slug: book.slug,
            title: book.title,
            authors: book.authors,
            host: book.host,
            starts_on: book.starts_on,
            ends_on: book.ends_on,
            current: book.current,
            chapters: book.chapters,
            pace_days: book.pace_days,
            cap: book.cap,
            members: book.members,
            cover_url: book.cover_url,
            ended: book.ended,
            state,
        };
    }

    const memberBook = {
        id: ulid(),
        slug: "the-art-of-doing-science",
        title: "The Art of Doing Science and Engineering",
        authors: "Richard Hamming",
        host: author,
        starts_on: offsetDate(ago(0), -7),
        pace_days: 7,
        current: 2,
        members: 4,
        cap: 8,
        state: "member",
        track: {
            id: ulid(),
            slug: "science-notes",
            title: "Science notes",
            status: "active",
            topics: ["Science"],
        },
    };

    tracks.push(memberBook.track);

    schedule(memberBook, [
        { title: "Orientation" },
        { title: "Foundations of the Digital Revolution" },
        { title: "History of Computers" },
    ]);

    reads.push(memberBook);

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

    const handleTaken = (handle) =>
        handle === person.handle || otherTracks.some((t) => t.owner.handle === handle);

    const imageUrls = (chunks) =>
        Object.fromEntries(
            chunks
                .flatMap((chunk) => chunk.blocks)
                .filter((b) => images.has(b.image_id))
                .map((b) => [b.image_id, "/media/" + images.get(b.image_id)]),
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

    const markdown = new Marked({
        renderer: {
            html: ({ text }) => escape(text),
            image: ({ text }) => escape(text),
            link({ href, tokens }) {
                const label = this.parser.parseInline(tokens);

                if (!/^https?:\/\//i.test(href)) {
                    return label;
                }

                return `<a href="${escape(href)}">${label}</a>`;
            },
        },
        extensions: [
            {
                name: "inlineFormula",
                level: "inline",
                start: (source) => source.indexOf("$"),
                tokenizer(source) {
                    const match = /^\$([^$\n]+)\$/.exec(source);

                    if (match) {
                        return { type: "inlineFormula", raw: match[0], tex: match[1] };
                    }
                },
                renderer: (token) => `<span class="math inline">${escape(token.tex)}</span>`,
            },
        ],
    });

    const renderChunks = (content) =>
        content.chunks.map((chunk, index) => ({
            position: index + 1,
            content: chunk,
            html: chunk.blocks
                .map((block) => {
                    if (block.type === "picture" && images.has(block.image_id)) {
                        return `<img src="/media/${images.get(block.image_id)}" alt="${escape(block.alt)}">`;
                    }

                    if (block.type === "formula") {
                        return `<div class="math display">${escape(block.tex)}</div>`;
                    }

                    if (block.type === "diagram" || block.type === "code") {
                        const lang = block.type === "diagram" ? "mermaid" : block.lang;

                        return `<div class="code" data-lang="${escape(lang)}"><pre><code>${escape(block.text)}</code></pre></div>`;
                    }

                    if (block.type === "text") {
                        return markdown.parse(block.md || "").trim();
                    }

                    if (block.type === "quote") {
                        let source = "";

                        if (block.source) {
                            source = `<p class="source">— ${escape(block.source)}</p>`;
                        }

                        return `<blockquote><p>${escape(block.text)}</p>${source}</blockquote>`;
                    }

                    return `<p>${escape(block.text)}</p>`;
                })
                .join(""),
        }));

    function profileTrack(t) {
        const items = [...posts.values()]
            .filter((p) => !p.deleted && p.track.id === t.id)
            .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

        const recent = items
            .map((p) => Math.floor((Date.now() - Date.parse(p.created_at)) / 604800000))
            .filter((week) => week >= 0 && week < 12);

        return {
            ...t,
            club: t.club || !!roadmaps.get(t.id)?.club,
            latest_html: items[0]?.html,
            recent_posts: recent.length,
            activity: {
                weeks: Array.from({ length: 12 }, (_, i) => recent.includes(11 - i)),
            },
        };
    }

    function publicPost(item) {
        return {
            ...item,
            own: false,
            saved: false,
            saved_at: undefined,
            image_urls: undefined,
            reactions: { ...item.reactions, mine: null },
            chunks: item.chunks?.map(({ position, html }) => ({ position, html })),
        };
    }

    let notificationSettings = {
        reactions: true,
        follows: true,
        new_tracks: true,
        book_clubs: true,
        comments: true,
    };

    const kenji = { id: "user-kenji", handle: "kenjisato", name: "Kenji Sato", color: "blue" };
    const mina = { id: "user-mina", handle: "minapark", name: "Mina Park", color: "pink" };
    const priya = { id: "user-priya", handle: "priyanair", name: "Priya Nair", color: "teal" };
    const amira = records.owner;

    const comments = createComments({
        viewer: person,
        people: [author, orkan, kenji, mina, priya, amira],
        posts,
        renderChunk: (chunk) => renderChunks({ chunks: [chunk] })[0].html,
    });

    const cache = comments.add(
        inference.id,
        kenji,
        "What was your cache usage before the change? vLLM reserves the KV pool up front, so `nvidia-smi` looks full either way.",
        { minutes: 60, reacted: { a: "insight", b: "insight", c: "sweet" } },
    );

    comments.add(
        inference.id,
        orkan,
        "Good point, I was only reading `nvidia-smi`. Checking the vLLM metrics tonight.",
        { parent: cache, minutes: 55 },
    );

    comments.add(
        inference.id,
        mina,
        "@orkan Look at `gpu_cache_usage_perc`. If it sits near **1**, requests get preempted.",
        { parent: cache, minutes: 48, reacted: { a: "learned" } },
    );

    comments.add(
        inference.id,
        orkan,
        "@minapark That was it. It sat near 1 the whole run. The graph goes in my next kuki.",
        { parent: cache, minutes: 20, reacted: { a: "dope", b: "sweet" } },
    );

    comments.add(
        inference.id,
        priya,
        "The 0.98 mistake is so real. I stay at 0.90 and keep the rest for whatever else touches the GPU.",
        { minutes: 50, reacted: { a: "sweet" } },
    );

    const pages = comments.add(
        inference.id,
        person,
        "I read about this last week, and the virtual memory comparison made it click. Is a block here the same thing as a page?",
        { minutes: 35, reacted: { a: "curious" } },
    );

    const pagesReply = comments.add(
        inference.id,
        orkan,
        "@ada Yes, same idea. Each block holds a fixed number of tokens, and a table keeps track of where they are.",
        { parent: pages, minutes: 30, reacted: { a: "sweet" } },
    );

    const circle = comments.add(
        post.id,
        author,
        "Did the picture of the circle come from the book, or did you draw it yourself?",
        { minutes: 90, reacted: { a: "curious" } },
    );

    const thanks = comments.add(
        post.id,
        orkan,
        "@ada This made homotopy click for me. Thanks for writing it up.",
        { minutes: 45 },
    );

    const clubRef = (book, extra) => ({
        slug: book.slug,
        title: book.title,
        cover_url: book.cover_url ?? null,
        ...extra,
    });

    return async ({ req, res, path, url, raw, bytes, json, signed }) => {
        const method = req.method;

        let body;

        if (raw && req.headers["content-type"]?.includes("application/json")) {
            body = JSON.parse(raw);
        } else {
            body = {};
        }

        const privatePage =
            ["/api/v1/feed", "/api/v1/invites", "/api/v1/notifications"].includes(path) ||
            /^\/api\/v1\/(me|drafts)(\/|$)/.test(path);

        if (!signed && (method !== "GET" || privatePage)) {
            json({ error: { code: "unauthorized", message: "Sign in first." } }, 401);

            return true;
        }

        if (await comments.handle({ method, path, url, body, json, res, signed })) {
            return true;
        }

        if (path === "/api/v1/me" && method === "GET") {
            // The fixture server returns the viewer; the demo adds its current tracks.
            person.tracks = tracks.map(({ id, title }) => ({ id, title }));

            return false;
        }

        if (path === "/api/v1/me" && (method === "PATCH" || method === "POST")) {
            if (body.display_name !== undefined && !body.display_name.trim()) {
                json({ error: { field: "display_name", message: "Enter your name." } }, 422);

                return true;
            }

            if (method === "POST") {
                if (!/^[a-z0-9_]{3,20}$/.test(body.handle || "") || handleTaken(body.handle)) {
                    json({ error: { field: "handle", message: "Choose another handle." } }, 422);

                    return true;
                }

                person.handle = body.handle;
            }

            if (body.display_name !== undefined) {
                person.name = body.display_name;
            }

            if (body.bio !== undefined) {
                person.bio = body.bio;
            }

            if (body.color !== undefined) {
                person.color = body.color;
            }

            // The fixture server returns the complete viewer, including theme and standing.
            return false;
        }

        if (path === "/api/v1/me/avatar" && method === "DELETE") {
            person.photo_url = null;
            res.writeHead(204);
            res.end();

            return true;
        }

        const avatar = path === "/api/v1/me/avatar" && method === "PUT";

        if (avatar || (path === "/api/v1/images" && method === "POST")) {
            if (typeof body.path !== "string" || !body.path) {
                json({ error: { message: "Add a path.", field: "path" } }, 422);

                return true;
            }

            if (avatar) {
                person.photo_url = "/media/" + body.path;
                json({ photo_url: person.photo_url });
            } else {
                const id = ulid();

                images.set(id, body.path);
                json({ id, url: "/media/" + body.path }, 201);
            }

            return true;
        }

        function visiblePosts() {
            const items = [...posts.values()].filter((item) => !item.deleted);

            if (signed) {
                return items;
            }

            return items.map(publicPost);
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

        const follow = otherTracks.find((t) => path === "/api/v1/tracks/" + t.id + "/follow");

        if (follow) {
            followAll.delete(follow.owner.handle);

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
            const owned = otherTracks.filter((t) => t.owner.handle === topic.owner.handle);

            if (path === profile + "/follows" && method === "PUT") {
                if (body.all) {
                    followAll.add(topic.owner.handle);
                } else {
                    followAll.delete(topic.owner.handle);
                }

                for (const t of owned) {
                    if (body.all || body.tracks?.includes(t.id)) {
                        followed.add(t.id);
                    } else {
                        followed.delete(t.id);
                    }
                }

                json({});

                return true;
            }

            if (path === profile) {
                json({
                    ...topic.owner,
                    indexable: owned.length > 0,
                    is_me: false,
                    tracks: owned.map(profileTrack),
                    follow: signed
                        ? {
                              all: followAll.has(topic.owner.handle),
                              tracks: owned.filter((t) => followed.has(t.id)).map((t) => t.id),
                          }
                        : undefined,
                });

                return true;
            }

            if (path === profile + "/tracks/" + topic.slug) {
                json({
                    track: topic,
                    owner: topic.owner,
                    indexable: true,
                    is_owner: false,
                    following: signed && followed.has(topic.id),
                    items: visiblePosts().filter((p) => p.track.id === topic.id),
                });

                return true;
            }
        }

        if (path === "/api/v1/me/following") {
            json({ tracks: following });

            return true;
        }

        if (path === "/api/v1/drafts" && method === "GET") {
            json({
                drafts: [...drafts.values()]
                    .filter((draft) => draft.status === "editing")
                    .map((draft) => ({
                        id: draft.id,
                        title: draft.content.title,
                        preview: draft.content.chunks[0]?.blocks
                            ?.find((block) => block.type === "text")
                            ?.md?.replaceAll("**", "")
                            .replace(/\s+/g, " ")
                            .trim()
                            .slice(0, 160),
                        track: tracks.find((t) => t.id === draft.track_id)?.title,
                        chunks: draft.content.chunks.length,
                        updated_at: draft.updated_at || new Date().toISOString(),
                    })),
            });

            return true;
        }

        if (path === "/api/v1/users/" + person.handle) {
            json({
                ...person,
                bio: person.bio ?? "Learning in public.",
                indexable: tracks.length > 0,
                is_me: signed,
                invited_by: orkan,
                first_post_at: post.created_at,
                tracks: tracks.map(profileTrack),
                follow: { all: false, tracks: [] },
            });

            return true;
        }

        if (["/api/v1/feed", "/api/v1/feed/public", "/api/v1/me/saved"].includes(path)) {
            const filter = url.searchParams.get("track");

            const items = visiblePosts()
                .filter((p) => {
                    if (path === "/api/v1/me/saved") {
                        return p.saved;
                    }

                    if (path === "/api/v1/feed/public") {
                        return true;
                    }

                    if (filter) {
                        return p.track.id === filter;
                    }

                    return p.own || followed.has(p.track.id);
                })
                .sort((a, b) => {
                    if (path === "/api/v1/me/saved") {
                        return Date.parse(b.saved_at) - Date.parse(a.saved_at);
                    }

                    return Date.parse(b.created_at) - Date.parse(a.created_at);
                });

            // Feeds return pages of 3, so the demo shows loading on scroll.
            const start = Number(url.searchParams.get("cursor")) || 0;
            const size = path === "/api/v1/me/saved" ? items.length : 3;

            json({
                items: items.slice(start, start + size),
                next: start + size < items.length ? String(start + size) : undefined,
                following: signed ? following : [],
                prompts:
                    showPrompt && !filter && path === "/api/v1/feed"
                        ? [{ track: cuda, owner: orkan }]
                        : [],
            });

            return true;
        }

        const postMatch = path.match(/^\/api\/v1\/posts\/([^/]+)(?:\/(save|reaction|restore))?$/);

        if (postMatch && posts.has(postMatch[1])) {
            const item = posts.get(postMatch[1]);
            const restoring = method === "POST" && postMatch[2] === "restore";
            const deleting = method === "DELETE" && !postMatch[2];

            if (
                (item.deleted && !restoring) ||
                ((deleting || restoring) && (!signed || !item.own))
            ) {
                json({ error: { code: "not_found", message: "Kuki not found." } }, 404);

                return true;
            }

            if (restoring) {
                item.deleted = false;
                res.writeHead(204);
                res.end();

                return true;
            }

            if (deleting) {
                item.deleted = true;
                const { id, slug, title } = item.track;
                const total = visiblePosts().filter((p) => p.track.id === id).length;

                const excerpt = item.html
                    .replace(/<[^>]+>/g, " ")
                    .replace(/\s+/g, " ")
                    .trim();

                json({
                    id: item.id,
                    label: item.title || excerpt.slice(0, 60),
                    track: { id, slug, title, handle: item.author.handle },
                    total,
                });

                return true;
            }

            if (method === "PUT" && !postMatch[2]) {
                if (!item.own) {
                    json({ error: { message: "Only the author can edit this kuki." } }, 403);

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
                item.saved_at = item.saved ? ago(0) : undefined;
            }

            if (postMatch[2] === "reaction") {
                item.reactions.mine = method === "DELETE" ? null : body.kind;
            }

            json({
                ...(signed ? item : publicPost(item)),
                indexable: !item.folded,
                own: signed && item.own,
                image_urls: signed && item.own ? item.image_urls : undefined,
                step_id: item.step_id || null,
                step_title: roadmaps
                    .get(item.track.id)
                    ?.steps.find((step) => step.id === item.step_id)?.title,
                reactors:
                    signed && item.own && item.id === post.id
                        ? {
                              total: readers.length,
                              counts: { slop: 1 },
                              people: readers,
                          }
                        : undefined,
                slop_reasons: signed && item.own && item.folded ? reasons.get(item.id) : undefined,
                following: signed && followed.has(item.track.id),
            });

            return true;
        }

        const draftMatch = path.match(/^\/api\/v1\/drafts\/([^/]+)(?:\/(post|discard|restore))?$/);

        if (draftMatch) {
            const id = draftMatch[1];
            const draft = drafts.get(id);

            if (draft?.status === "discarded") {
                json({ error: { code: "gone", message: "This draft was discarded." } }, 410);

                return true;
            }

            if (draft?.status === "posted" && method !== "GET") {
                if (draftMatch[2] === "post") {
                    json({ id: draft.post_id });
                } else {
                    json(
                        {
                            error: {
                                code: "conflict",
                                message: "This draft has already been posted.",
                            },
                        },
                        409,
                    );
                }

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
                json({ error: { code: "not_found", message: "Draft is in the trash." } }, 404);

                return true;
            }

            if (draft?.status === "trashed") {
                json({ error: { code: "gone", message: "Draft is in the trash." } }, 410);

                return true;
            }

            if (method === "GET" && draft?.status === "editing") {
                json({ ...draft, image_urls: imageUrls(draft.content.chunks) });

                return true;
            }

            if (draftMatch[2] === "post" && draft && body.revision === draft.revision) {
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

        const check = path.match(/^\/api\/v1\/tracks\/([^/]+)\/roadmap\/steps\/([^/]+)\/check$/);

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
                const steps = plan?.steps.filter((step) => step.open !== false) ?? [];

                json({
                    club: plan?.club ?? false,
                    selected:
                        (plan?.club ? steps.at(-1) : steps.find((step) => !step.checked_at))?.id ??
                        "",
                    steps,
                });

                return true;
            }

            if (trackMatch[2] === "roadmap") {
                if (method === "PUT") {
                    if (body.version !== (plan?.version ?? 0)) {
                        json(
                            {
                                error: {
                                    code: "conflict",
                                    message: "The roadmap changed. Reload it and try again.",
                                },
                            },
                            409,
                        );

                        return true;
                    }

                    const steps = body.steps.map((step, i) => {
                        const original = plan?.steps.find((s) => s.id === step.id);

                        return {
                            ...original,
                            ...step,
                            id: step.id || ulid(),
                            position: i + 1,
                            body_html:
                                original && original.body_md === step.body_md
                                    ? original.body_html
                                    : markdown.parse(step.body_md || "").trim(),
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

        const roadmapPath = path.match(/^\/api\/v1\/users\/([^/]+)\/tracks\/([^/]+)\/roadmap$/);

        if (roadmapPath) {
            const [, handle, slug] = roadmapPath;

            let item;

            if (handle === person.handle) {
                item = tracks.find((t) => t.slug === slug);
            } else {
                item = otherTracks.find((t) => t.owner.handle === handle && t.slug === slug);
            }

            const plan = roadmaps.get(item?.id);

            if (!plan) {
                json({ error: { message: "No roadmap yet." } }, 404);

                return true;
            }

            json({
                ...plan,
                steps: plan.steps.map((step) => ({
                    ...step,
                    kukis: visiblePosts().filter(
                        (p) => p.track.id === item.id && p.step_id === step.id,
                    ),
                })),
            });

            return true;
        }

        if (path.startsWith("/api/v1/users/" + person.handle + "/tracks/") && !roadmapPath) {
            const item = tracks.find((t) => t.slug === path.split("/").pop());

            if (item) {
                const book = reads.find((r) => r.track?.id === item.id);

                json({
                    track: item,
                    club: book && {
                        slug: book.slug,
                        title: book.title,
                        cover_url: book.cover_url,
                    },
                    owner: person,
                    indexable: true,
                    is_owner: signed,
                    followers: signed ? 2 : null,
                    following: false,
                    items: visiblePosts()
                        .filter((p) => p.track.id === item.id)
                        .map((p) => ({
                            ...p,
                            chapter: book?.chapter_list.find((c) => c.id === p.step_id),
                        })),
                });

                return true;
            }
        }

        if (path === "/api/v1/reads") {
            if (method === "GET") {
                const list = reads.filter((r) => !r.ended).map((r) => summary(r, signed));

                json({
                    soon: list.filter((r) => !r.current),
                    underway: list.filter((r) => r.current),
                });

                return true;
            }

            const form = await new Request("http://127.0.0.1/reads", {
                method: "POST",
                headers: { "content-type": req.headers["content-type"] },
                body: bytes,
            }).formData();

            const chapters = form
                .getAll("chapters")
                .map((title) => ({ title: title.trim() }))
                .filter((c) => c.title);

            if (!chapters.length) {
                json({ error: { message: "Add a chapter." } }, 422);

                return true;
            }

            const cover = form.get("cover_path");
            const cover_url = cover ? "/media/" + cover : null;

            const starts_on = form.get("starts_on");

            json(
                hostRead(
                    {
                        slug: ulid().toLowerCase(),
                        title: form.get("title"),
                        authors: form.get("authors"),
                        question: form.get("question"),
                        cover_url,
                        starts_on,
                        current: Date.parse(starts_on) <= Date.now() ? 1 : 0,
                        pace_days: Number(form.get("pace_days")),
                    },
                    chapters,
                    form.get("track_name"),
                    form.getAll("topics"),
                ),
                201,
            );

            return true;
        }

        if (path.startsWith("/api/v1/reads/")) {
            const [slug, section, id, decision] = path.slice("/api/v1/reads/".length).split("/");
            const book = reads.find((r) => r.slug === slug);

            if (!book) {
                json({ error: { message: "Read not found." } }, 404);

                return true;
            }

            const host = signed && book.state === "host";

            if (method !== "GET") {
                if (section === "leave" && method === "POST") {
                    if (book.state !== "member") {
                        json({ error: { message: "Only a member can leave this read." } }, 403);

                        return true;
                    }

                    book.state = "none";
                    book.members--;
                    const plan = roadmaps.get(book.track.id);

                    plan.club = false;

                    for (const step of plan.steps) {
                        step.open = true;
                    }

                    book.track = null;
                } else if (section === "requests" && !id && book.state === "none" && !book.ended) {
                    book.state = "pending";
                } else if (!host) {
                    json({ error: { message: "Only the host can do that." } }, 403);

                    return true;
                } else if (section === "end") {
                    book.ended = true;
                    book.requests = [];
                    schedule(book, book.chapter_list);
                } else if (section === "chapters") {
                    if (book.chapter_list.some((c, i) => c.open && body.chapters[i]?.id !== c.id)) {
                        json({ error: { message: "Open chapters cannot move." } }, 422);

                        return true;
                    }

                    schedule(book, body.chapters);
                } else if (section === "requests" && id) {
                    const request = book.requests.find((q) => q.user_id === id);

                    if (!request || (decision === "approve" && book.members >= book.cap)) {
                        json({ error: { message: "Request unavailable or read full." } }, 422);

                        return true;
                    }

                    if (decision === "approve") {
                        const { name, handle, color, user_id, track_name } = request;

                        book.people.push({
                            id: user_id,
                            name,
                            handle,
                            color,
                            user_id,
                            joined_at: new Date().toISOString(),
                            track: { title: track_name },
                        });

                        book.members++;
                    }

                    book.requests = book.requests.filter((q) => q !== request);
                } else if (section === "members" && id) {
                    book.people = book.people.filter((p) => p.host || p.user_id !== id);
                    book.members = book.people.length;
                }
            }

            const itemsFor = (c) => visiblePosts().filter((p) => p.step_id === c.id);

            const chapter_list = book.chapter_list.map((c) => {
                const items = itemsFor(c);

                return {
                    ...c,
                    kukis: items.length,
                    readers: new Set(items.map((p) => p.author?.handle)).size,
                };
            });

            const member = signed && book.state === "member";

            const info = {
                ...summary(book, signed),
                question: book.question,
                chapter_list,
                track: host || member ? book.track : null,
            };

            if (section === "chapters" && id) {
                const chapter = chapter_list[Number(id) - 1];

                if (!chapter) {
                    json({ error: { message: "Chapter not found." } }, 404);

                    return true;
                }

                json({
                    read: info,
                    chapter,
                    prev_chapter: chapter_list[chapter.n - 2],
                    next_chapter: chapter_list[chapter.n],
                    items: itemsFor(chapter),
                    step_id: (host || member) && chapter.open ? chapter.id : "",
                });
            } else {
                json(host ? { ...info, requests: book.requests, people: book.people } : info);
            }

            return true;
        }

        if (path === "/api/v1/me/slop-reasons") {
            if (!signed) {
                json({ error: { message: "Sign in first." } }, 401);

                return true;
            }

            json({
                posts: [...reasons].flatMap(([id, feedback]) => {
                    const item = posts.get(id);

                    if (item && !item.deleted) {
                        return [
                            {
                                post_id: id,
                                track_title: item.track.title,
                                posted_at: item.created_at,
                                folded: item.folded,
                                post_html: item.html,
                                reasons: feedback,
                            },
                        ];
                    }

                    return [];
                }),
            });

            return true;
        }

        if (path === "/api/v1/notifications/settings" && method === "PATCH" && signed) {
            notificationSettings = { ...notificationSettings, ...body };
            json(notificationSettings);

            return true;
        }

        if (path === "/api/v1/notifications" && method === "GET") {
            if (url.searchParams.get("cursor") === "older") {
                json({
                    items: [
                        {
                            id: "older-invite",
                            kind: "invite_accepted",
                            actors: [orkan],
                            at: ago(24 * 40),
                        },
                    ],
                });

                return true;
            }

            json({
                next: "older",
                items: [
                    {
                        id: "comment-reply",
                        kind: "reply",
                        new: true,
                        actors: [orkan],
                        post_id: inference.id,
                        post_title: posts.get(inference.id).title,
                        comment_id: pagesReply,
                        excerpt:
                            "@ada Yes, same idea. Each block holds a fixed number of tokens, and a table keeps track of where they are.",
                        at: ago(0.5),
                    },
                    {
                        id: "comment-kuki",
                        kind: "comment",
                        new: true,
                        actors: [author],
                        post_id: post.id,
                        post_title: post.title,
                        comment_id: circle,
                        excerpt:
                            "Did the picture of the circle come from the book, or did you draw it yourself?",
                        at: ago(1.5),
                    },
                    {
                        id: "comment-mention",
                        kind: "mention",
                        actors: [orkan],
                        post_id: post.id,
                        post_title: post.title,
                        comment_id: thanks,
                        excerpt: "@ada This made homotopy click for me. Thanks for writing it up.",
                        at: ago(4),
                    },
                    {
                        id: "notice-1",
                        kind: "reaction",
                        new: true,
                        actors: [orkan, author],
                        has_more: true,
                        post_id: post.id,
                        post_title: post.title,
                        post_html: post.html,
                        reactions: post.reactions,
                        at: ago(1),
                    },
                    {
                        id: "follow",
                        kind: "follow",
                        new: true,
                        actors: [{ ...author, tracks: [measure.title] }],
                        track: { ...track, handle: person.handle },
                        at: ago(3),
                    },
                    ...(showPrompt
                        ? [
                              {
                                  id: "new-track",
                                  kind: "new_track",
                                  new: true,
                                  actors: [orkan],
                                  track: { ...cuda, handle: orkan.handle },
                                  prompt: "open",
                                  at: ago(5),
                              },
                          ]
                        : []),
                    {
                        id: "club-request",
                        kind: "club_request",
                        new: true,
                        actors: [orkan],
                        count: 0,
                        read: clubRef(read, { full: read.members >= read.cap }),
                        track: read.track,
                        at: ago(0.2),
                    },
                    {
                        id: "club-requests-full",
                        kind: "club_request",
                        new: true,
                        actors: [author],
                        count: 2,
                        read: clubRef(read, { full: true }),
                        track: read.track,
                        at: ago(0.7),
                    },
                    {
                        id: "chapter-open",
                        kind: "chapter_open",
                        new: true,
                        read: clubRef(memberBook),
                        chapter: memberBook.current,
                        chapter_title: memberBook.chapter_list[memberBook.current - 1].title,
                        track: memberBook.track,
                        at: ago(1.5),
                    },
                    {
                        id: "club-approved",
                        kind: "club_approved",
                        actors: [author],
                        read: clubRef(memberBook, { starts_on: memberBook.starts_on }),
                        track: memberBook.track,
                        at: ago(24 * 8),
                    },
                    {
                        id: "club-removed",
                        kind: "club_removed",
                        read: clubRef(upcoming),
                        track: { ...track, handle: person.handle },
                        at: ago(24 * 3),
                    },
                    {
                        id: "private-reason",
                        kind: "slop",
                        post_id: "folded",
                        reason: reasons.get("folded")[0].text,
                        at: ago(48),
                    },
                    {
                        id: "trusted",
                        kind: "trust_level",
                        new: true,
                        at: ago(6),
                        trust: { level: 3, up: true },
                    },
                    {
                        id: "fold-notice",
                        kind: "trust_level",
                        post_id: "folded",
                        post_html: posts.get("folded").html,
                        at: ago(24),
                        trust: { level: 2, why: "fold", up: false, until: ago(-89 * 24) },
                    },
                    {
                        id: "steady",
                        kind: "trust_level",
                        at: ago(48),
                        trust: { level: 2, up: true, why: "expired" },
                    },
                    {
                        id: "break",
                        kind: "trust_level",
                        at: ago(72),
                        trust: { level: 2, why: "break", up: false },
                    },
                ],
                settings: notificationSettings,
            });

            return true;
        }

        if (path === "/api/v1/explore") {
            const sort = url.searchParams.get("sort") || "consistent";
            const slug = url.searchParams.get("topic");

            let topic;

            if (slug) {
                topic = {
                    slug,
                    name: slug === "inference-engineering" ? topicName : slug,
                };
            } else {
                topic = null;
            }

            const items = discovery.filter((t) => !topic || t.topics.includes(topic.name));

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

            const topics = [{ slug: "inference-engineering", name: topicName, learners: 14 }];

            const catalog = [
                ...discovery.toSorted(
                    (a, b) => Number(matches(b.title)) - Number(matches(a.title)),
                ),
                measure,
                records,
                cuda,
                ...tracks.map((t) => ({ ...t, owner: person, mine: signed })),
            ];

            const people = new Map(catalog.map((t) => [t.owner.handle, t.owner]));

            const results = {
                tracks: catalog
                    .filter((t) => matches(t.title, ...(t.topics ?? [])))
                    .map((t) => ({
                        ...t,
                        posts: t.posts ?? 0,
                        following: signed && followed.has(t.id),
                    })),
                people: [...people.values()]
                    .filter((p) => matches(p.name, p.handle, p.bio))
                    .map((p) => ({
                        ...p,
                        tracks: catalog.filter((t) => t.owner.handle === p.handle).length,
                    })),
                topics: topics.filter((t) => matches(t.name)),
                kukis: visiblePosts()
                    .filter((p) => matches(p.title, p.track.title, p.html))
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
            const handle = path.split("/").pop();

            json(
                handleTaken(handle)
                    ? {
                          available: false,
                          message: "@" + handle + " is taken. Try @" + handle + "_reads.",
                      }
                    : { available: true },
            );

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
