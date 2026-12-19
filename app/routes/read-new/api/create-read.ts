import type { Book } from "../../../api/books.server";
import { client } from "../../../api/client";
import { storeBookCover, uploadImage } from "../../../api/upload";

// cover is true when the reader picked their own cover file.
export async function createRead(form: FormData, cover: boolean, book?: Book) {
    const file = form.get("cover");

    form.delete("cover");

    if (cover && file instanceof File) {
        form.set("cover_path", (await uploadImage(file, "cover")).path);
    } else if (book?.cover_url) {
        // Without Open Library's cover, the read starts with a drawn one.
        const stored = await storeBookCover(book.isbn).catch(() => null);

        if (stored) {
            form.set("cover_path", stored.path);
        }
    }

    return client.POST("/api/v1/reads", { body: form as never });
}
