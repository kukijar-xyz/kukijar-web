import { useMutation } from "@tanstack/react-query";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, ReactNodeViewRenderer, useEditor } from "@tiptap/react";
import { useEffect, useRef } from "react";
import { Plus, Quote, Image, Sigma, SquareCode, Workflow } from "lucide-react";
import { inlineFormula } from "./inline-math";
import { EditorToolbar } from "./toolbar";
import { client } from "../api/client";
import { Button, Input, Menu, MenuItem, Stack, Status } from "../components/ui";
import { AttachmentView } from "./attachment-view";
import type { Block, Chunk } from "./content";
import {
  Attachment,
  blocksToDoc,
  docToBlocks,
  TextBlock,
  textKit,
  visibleLength,
} from "./converter";

const attachment = Attachment.extend({
  addNodeView() {
    return ReactNodeViewRenderer(AttachmentView);
  },
});

export function ChunkEditor({
  chunk,
  active,
  disabled,
  onUploading,
  onChange,
  onImage,
}: {
  chunk: Chunk;
  active: boolean;
  disabled: boolean;
  onUploading: (pending: boolean) => void;
  onChange: (blocks: Block[]) => void;
  onImage: (id: string, url: string) => void;
}) {
  const addedBlock = useRef<string | null>(null);
  const upload = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [textKit, TextBlock, attachment, inlineFormula, Markdown],
    content: blocksToDoc(chunk.blocks),
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(docToBlocks(editor.getJSON())),
    editorProps: {
      attributes: {
        "aria-label": "Chunk text",
        role: "textbox",
        "aria-multiline": "true",
      },
      handlePaste(view, event) {
        const text = event.clipboardData?.getData("text/plain") || "";
        const m = /^\s*```([\w+-]*)\n([\s\S]*?)\n```\s*$/.exec(text);
        if (!m) {
          return false;
        }

        const block: Block = {
          id: crypto.randomUUID(),
          type: "code",
          lang: m[1],
          text: m[2],
        };
        view.dispatch(
          view.state.tr.replaceSelectionWith(
            view.state.schema.nodes.kukiBlock.create({ block }),
          ),
        );

        return true;
      },
    },
  });
  useEffect(() => {
    if (
      editor &&
      JSON.stringify(docToBlocks(editor.getJSON())) !==
        JSON.stringify(chunk.blocks)
    ) {
      editor.commands.setContent(blocksToDoc(chunk.blocks), {
        emitUpdate: false,
      });
    }
  }, [editor, chunk.blocks]);
  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [editor, disabled]);
  const add = (type: Block["type"], extra: Partial<Block> = {}) => {
    if (!editor) {
      return;
    }

    const { doc } = editor.state;
    const last = doc.lastChild;

    let position;
    if (last?.type.name === "paragraph" && !last.content.size) {
      position = doc.content.size - last.nodeSize;
    } else {
      position = doc.content.size;
    }

    const id = crypto.randomUUID();
    editor.commands.insertContentAt(position, {
      type: "kukiBlock",
      attrs: { block: { id, type, ...extra } },
    });

    if (type === "picture") {
      editor.commands.focus();
    } else {
      // The menu focuses the attachment input when it closes.
      addedBlock.current = id;
    }
  };
  const picture = useMutation({
    mutationFn: async (file: File) => {
      if (
        !["image/jpeg", "image/png", "image/gif", "image/webp"].includes(
          file.type,
        )
      ) {
        throw new Error("Choose a JPEG, PNG, GIF or WebP picture.");
      }

      if (file.size > 5 * 1024 * 1024) {
        throw new Error("Choose a picture smaller than 5 MB.");
      }

      const form = new FormData();
      form.set("image", file);
      const { data } = await client.POST("/api/v1/images", {
        body: form as never,
      });
      if (!data?.id || !data.url) {
        throw new Error(
          "The server did not confirm the picture upload. Please try again.",
        );
      }

      return data;
    },
    onSuccess: (image) => {
      onImage(image.id!, image.url!);
      add("picture", { image_id: image.id, alt: "" });
    },
    onSettled: () => {
      if (upload.current) {
        upload.current.value = "";
      }
    },
  });
  useEffect(() => {
    onUploading(picture.isPending);
  }, [picture.isPending, onUploading]);

  return (
    <Stack className="chunk-content">
      <EditorContent editor={editor} />
      {editor && active && (
        <EditorToolbar editor={editor}>
          <Menu
            className="attachment-menu w-51 rounded-tile p-1.5 shadow-[0_14px_34px_rgb(var(--shade)/15%)]"
            align="start"
            sideOffset={8}
            collisionPadding={12}
            onCloseAutoFocus={(event) => {
              const id = addedBlock.current;
              addedBlock.current = null;
              if (!id || editor.isDestroyed) {
                return;
              }

              const input = editor.view.dom.querySelector<HTMLElement>(
                `[data-block-id="${id}"] :is(textarea,input)`,
              );
              if (input) {
                event.preventDefault();
                input.focus();
              }
            }}
            trigger={
              <Button
                type="button"
                className="size-11 flex-none rounded-full bg-transparent p-0 text-ink hover:bg-transparent data-[state=open]:bg-soft desktop:size-9"
                disabled={picture.isPending}
                aria-label="Add a quote, picture, formula, code or diagram"
              >
                <Plus size={18} aria-hidden="true" />
              </Button>
            }
          >
            <MenuItem onSelect={() => add("quote")}>
              <Quote size={18} aria-hidden="true" /> Quote
            </MenuItem>
            <MenuItem onSelect={() => upload.current?.click()}>
              <Image size={18} aria-hidden="true" /> Picture
            </MenuItem>
            <MenuItem onSelect={() => add("formula")}>
              <Sigma size={18} aria-hidden="true" /> Formula
            </MenuItem>
            <MenuItem onSelect={() => add("code")}>
              <SquareCode size={18} aria-hidden="true" /> Code
            </MenuItem>
            <MenuItem onSelect={() => add("diagram")}>
              <Workflow size={18} aria-hidden="true" /> Diagram
            </MenuItem>
          </Menu>
        </EditorToolbar>
      )}
      <Input
        ref={upload}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        className="hidden"
        aria-label="Choose picture"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            picture.mutate(file);
          }
        }}
      />
      <Status error={picture.isError} errorTitle="Couldn’t upload the picture">
        {picture.error?.message ||
          (picture.isPending ? "Uploading picture…" : null)}
      </Status>
      {visibleLength(chunk.blocks) >= 850 && (
        <span
          role="status"
          className={
            visibleLength(chunk.blocks) > 1000
              ? "text-sm text-danger"
              : "text-right text-xs text-muted"
          }
        >
          {visibleLength(chunk.blocks) > 1000
            ? `${visibleLength(chunk.blocks) - 1000} over the limit`
            : `${1000 - visibleLength(chunk.blocks)} left`}
        </span>
      )}
    </Stack>
  );
}
