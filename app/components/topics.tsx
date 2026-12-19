import { useState } from "react";
import { X } from "lucide-react";
import { TopicHint } from "./topic-hint";
import { Button, Input } from "./ui";

export function Topics({
    selected,
    setSelected,
    topics,
    help,
}: {
    selected: string[];
    setSelected: (items: string[]) => void;
    topics?: { slug?: string; name?: string }[];
    help?: string;
}) {
    const [query, setQuery] = useState("");
    const pendingTopic = query.trim().replace(/\s+/g, " ");

    let chosen;

    if (
        pendingTopic &&
        !selected.some((chosenTopic) => chosenTopic.toLowerCase() === pendingTopic.toLowerCase())
    ) {
        chosen = [...selected, pendingTopic];
    } else {
        chosen = selected;
    }

    const addTopic = () => {
        setSelected(chosen);
        setQuery("");
    };

    return (
        <fieldset className="track-topics">
            {chosen.map((topic) => (
                <input type="hidden" name="topics" key={topic} value={topic} />
            ))}
            <legend className="mb-2">
                Topics <span>(up to 3)</span>
            </legend>
            <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-xl border border-line-strong px-2 py-1.5">
                {selected.map((topic) => (
                    <span
                        key={topic}
                        className="inline-flex max-w-full items-center gap-0.5 rounded-lg bg-soft pr-0.5 pl-2.5 text-sm leading-ui font-semibold wrap-anywhere text-body"
                    >
                        {topic}
                        <Button
                            variant="ghost"
                            className="w-9 min-h-9 shrink-0 p-0 desktop:w-8 desktop:min-h-8"
                            type="button"
                            aria-label={"Remove " + topic}
                            onClick={() =>
                                setSelected(
                                    selected.filter((selectedTopic) => selectedTopic !== topic),
                                )
                            }
                        >
                            <X size={14} />
                        </Button>
                    </span>
                ))}
                {selected.length < 3 && (
                    <Input
                        id="topics"
                        className="min-h-8.5 min-w-0 grow shrink basis-40 rounded-none border-0 bg-transparent px-1.5 py-0 text-label leading-ui"

                        maxLength={40}
                        value={query}
                        placeholder="Add a topic"
                        aria-label="Add a topic"
                        aria-describedby="topic-help"
                        list="topic-suggestions"
                        autoComplete="off"
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.nativeEvent.isComposing) {
                                return;
                            }

                            if (event.key === "Enter" || event.key === ",") {
                                event.preventDefault();
                                addTopic();
                            }

                            if (event.key === "Backspace" && !query) {
                                setSelected(selected.slice(0, -1));
                            }
                        }}
                    />
                )}
                <datalist id="topic-suggestions">
                    {topics
                        ?.filter((option) => option.name && !selected.includes(option.name))
                        .map((option) => (
                            <option key={option.slug} value={option.name} />
                        ))}
                </datalist>
            </div>
            <p id="topic-help" className="mt-2">
                {help ?? <TopicHint full={selected.length === 3} />}
            </p>
        </fieldset>
    );
}
