export const reactions = [
    { id: "sweet", emoji: "🍪", label: "Sweet" },
    { id: "insight", emoji: "💡", label: "Insightful" },
    { id: "dope", emoji: "🔥", label: "Dope" },
    { id: "curious", emoji: "👀", label: "Interesting" },
    { id: "learned", emoji: "🧠", label: "Learned this" },
    { id: "slop", emoji: "🗑️", label: "Slop" },
] as const;

export type Kind = (typeof reactions)[number]["id"];
