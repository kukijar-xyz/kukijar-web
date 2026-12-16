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
    <div className="editor-code mt-0.5">
      <div className="editor-code-controls">
        <Select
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
