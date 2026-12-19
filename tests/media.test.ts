import { NoSuchKey, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { mediaFile, store, storedPNG, uploadURL } from "@api/media.server";

const key = "uploads/u1/01KDA0000000000000000000AA";
const sent: { name: string; input: Record<string, unknown> }[] = [];
let stored: Uint8Array;

beforeEach(() => {
    vi.stubEnv("BUCKET_ENDPOINT", "https://storage.example.com");
    vi.stubEnv("BUCKET_NAME", "media");
    vi.stubEnv("BUCKET_REGION", "auto");
    vi.stubEnv("BUCKET_ACCESS_KEY_ID", "id");
    vi.stubEnv("BUCKET_SECRET_ACCESS_KEY", "secret");
    sent.length = 0;

    vi.spyOn(S3Client.prototype, "send").mockImplementation((async (command: {
        constructor: { name: string };
        input: Record<string, unknown>;
    }) => {
        sent.push({ name: command.constructor.name, input: command.input });

        if (command.constructor.name === "GetObjectCommand") {
            return { Body: { transformToByteArray: async () => stored } };
        }

        return {};
    }) as never);
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
});

async function status(promise: Promise<unknown>) {
    const error = await promise.catch((error) => error);

    return error instanceof Response ? error.status : error;
}

test("presigned uploads accept only images up to 5 MB", async () => {
    expect(await status(uploadURL("u1", "text/plain", 10))).toBe(422);
    expect(await status(uploadURL("u1", "image/png", 5 * 1024 * 1024 + 1))).toBe(422);
    const { key, url } = await uploadURL("u1", "image/png", 10);

    expect(key).toMatch(/^uploads\/u1\/[0-9A-Z]{26}$/);
    expect(url).toContain("X-Amz-SignedHeaders=content-length%3Bcontent-type");
    expect(url).not.toContain("checksum");
});

test("a person can store only their own upload", async () => {
    expect(await status(store("u2", key, "picture"))).toBe(422);
    expect(await status(store("u1", "u1/x.png", "picture"))).toBe(422);
    expect(sent).toEqual([]);
});

test("avatars become a 400 px square JPEG and the upload is deleted", async () => {
    stored = await sharp({
        create: { width: 800, height: 600, channels: 3, background: "red" },
    })
        .png()
        .toBuffer();

    const result = await store("u1", key, "avatar");

    expect(result).toMatchObject({ width: 400, height: 400 });
    expect(result.path).toMatch(/^avatars\/u1\/[0-9A-Z]{26}\.jpg$/);

    expect(sent.map((c) => c.name)).toEqual([
        "GetObjectCommand",
        "PutObjectCommand",
        "DeleteObjectCommand",
    ]);

    expect(sent[1].input).toMatchObject({
        Key: result.path,
        ContentType: "image/jpeg",
    });

    expect(sent[2].input).toMatchObject({ Key: key });
});

test("pictures keep their format and lose their metadata", async () => {
    stored = await sharp({
        create: { width: 30, height: 20, channels: 3, background: "blue" },
    })
        .jpeg()
        .withExif({ IFD0: { Copyright: "secret place" } })
        .toBuffer();

    expect((await sharp(stored).metadata()).exif).toBeDefined();
    const result = await store("u1", key, "picture");

    expect(result).toMatchObject({ width: 30, height: 20 });
    expect(result.path).toMatch(/^u1\/[0-9A-Z]{26}\.jpg$/);
    const body = sent[1].input.Body as Buffer;

    expect((await sharp(body).metadata()).exif).toBeUndefined();
});

test("a file that is not an image is refused and its upload is deleted", async () => {
    stored = new TextEncoder().encode("not an image");
    expect(await status(store("u1", key, "cover"))).toBe(422);
    expect(sent.map((c) => c.name)).toEqual(["GetObjectCommand", "DeleteObjectCommand"]);
});

test("media hides uploads and answers 404 for missing files", async () => {
    expect((await mediaFile(key)).status).toBe(404);

    vi.mocked(S3Client.prototype.send).mockRejectedValueOnce(
        new NoSuchKey({ message: "missing", $metadata: {} }),
    );

    expect((await mediaFile("u1/missing.png")).status).toBe(404);
});

test("a stored PNG is rendered once and then read from the bucket", async () => {
    const render = vi.fn(async () => new Uint8Array([1]));

    stored = new Uint8Array([2]);
    expect(await storedPNG("cards/p1-v1.png", render)).toEqual(new Uint8Array([2]));
    expect(render).not.toHaveBeenCalled();

    vi.mocked(S3Client.prototype.send).mockRejectedValueOnce(
        new NoSuchKey({ message: "missing", $metadata: {} }),
    );

    expect(await storedPNG("cards/p1-v1.png", render)).toEqual(new Uint8Array([1]));

    expect(sent[1]).toMatchObject({
        name: "PutObjectCommand",
        input: { Key: "cards/p1-v1.png", ContentType: "image/png" },
    });
});

test("a stored PNG is still served when the bucket fails or is not configured", async () => {
    const render = vi.fn(async () => new Uint8Array([1]));

    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(S3Client.prototype.send).mockRejectedValue(new Error("bucket down"));
    expect(await storedPNG("cards/p1-v1.png", render)).toEqual(new Uint8Array([1]));
    expect(console.error).toHaveBeenCalledTimes(2);

    vi.stubEnv("BUCKET_ENDPOINT", "");
    expect(await storedPNG("cards/p1-v1.png", render)).toEqual(new Uint8Array([1]));
    expect(render).toHaveBeenCalledTimes(2);
});
