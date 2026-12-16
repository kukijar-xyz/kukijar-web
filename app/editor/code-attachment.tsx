import hljs from "highlight.js/lib/common";
import { Trash2 } from "lucide-react";
import { Button, Select, Textarea } from "../components/ui";
import type { Block } from "./content";

const languages = hljs.listLanguages();

export function updateCode(block: Block, text: string): Block {
  const automatic = block.lang_auto || !block.lang;

  return {
    ...block,
    text,
    lang: automatic
      ? hljs.highlightAuto(text, languages).language || ""
      : block.lang,
    lang_auto: automatic,
  };
}

export function CodeAttachment({
  block,
  onChange,
  onRemove,
}: {
  block: Block;
  onChange: (block: Block) => void;
  onRemove: () => void;
}) {
  const automatic = block.lang_auto || !block.lang;

  return (
    <div className="mt-0.5 min-w-0 rounded-xl bg-(--code-bg) text-(color:--code-text)">
      <div className="flex h-9 items-center justify-between pt-1 pr-1.5 pl-3.5 desktop:h-8.5">
        <Select
          className="h-11 min-h-11 w-auto max-w-[calc(100%-32px)] rounded-md border-0 bg-(--code-bg) p-0 text-xs leading-6 font-medium text-(color:--code-head) desktop:h-6 desktop:min-h-6"
          aria-label="Code language"
          value={automatic ? "auto" : block.lang}
          onChange={(event) => {
            const lang = event.target.value;
            onChange(
              updateCode(
                {
                  ...block,
                  lang: lang === "auto" ? "" : lang,
                  lang_auto: lang === "auto",
                },
                block.text || "",
              ),
            );
          }}
        >
          <option value="auto">
            {automatic && block.lang
              ? `Auto · ${hljs.getLanguage(block.lang)?.name || block.lang}`
              : "Auto-detect"}
          </option>
          {block.lang && !languages.includes(block.lang) && (
            <option value={block.lang}>
              {hljs.getLanguage(block.lang)?.name || block.lang}
            </option>
          )}
          {languages.map((language) => (
            <option key={language} value={language}>
              {hljs.getLanguage(language)?.name || language}
            </option>
          ))}
        </Select>
        <Button
          className="size-11 min-h-11 border-0 bg-transparent p-0 text-(color:--code-head) hover:bg-transparent desktop:size-6 desktop:min-h-6"
          type="button"
          variant="ghost"
          size="small"
          aria-label="Remove code"
          onClick={onRemove}
        >
          <Trash2 size={14} aria-hidden="true" />
        </Button>
      </div>
      <Textarea
        className="block min-h-0 w-full resize-none overflow-x-auto rounded-none rounded-b-xl border-0 bg-transparent px-3.5 pt-1 pb-3 font-mono text-base leading-excerpt font-normal whitespace-pre text-(color:--code-text) desktop:text-caption"
        aria-label="Code"
        placeholder="Paste your code"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        wrap="off"
        rows={Math.max(2, (block.text || "").split("\n").length)}
        value={block.text || ""}
        onChange={(event) => onChange(updateCode(block, event.target.value))}
      />
    </div>
  );
}
