import { Extension } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

// Set { pos, src } to show a picture while it uploads, or null to hide it.
export const pendingPicture = new PluginKey<DecorationSet>("pendingPicture");

function preview(source: string) {
    const wrapper = document.createElement("span");

    wrapper.className = "relative mt-2.5 flex min-h-11 w-fit min-w-11 items-center justify-center";
    wrapper.setAttribute("role", "status");
    wrapper.setAttribute("aria-label", "Uploading picture");
    const image = document.createElement("img");

    image.src = source;
    image.alt = "";
    image.className = "max-h-45 w-auto max-w-full rounded-lg opacity-50 desktop:max-h-50";
    const spinner = document.createElement("span");

    spinner.className =
        "absolute size-8 rounded-full border-3 border-card border-t-content bg-card shadow-md motion-safe:animate-spin";

    wrapper.append(image, spinner);

    return wrapper;
}

// A decoration, not a node, so drafts never save a picture that has no image yet.
export const picturePreview = Extension.create({
    name: "picturePreview",
    addProseMirrorPlugins() {
        return [
            new Plugin({
                key: pendingPicture,
                state: {
                    init: () => DecorationSet.empty,
                    apply(transaction, set) {
                        const meta = transaction.getMeta(pendingPicture);

                        if (meta === null) {
                            return DecorationSet.empty;
                        }

                        if (meta) {
                            return DecorationSet.create(transaction.doc, [
                                Decoration.widget(meta.pos, () => preview(meta.src)),
                            ]);
                        }

                        return set.map(transaction.mapping, transaction.doc);
                    },
                },
                props: {
                    decorations: (state) => pendingPicture.getState(state),
                },
            }),
        ];
    },
});
