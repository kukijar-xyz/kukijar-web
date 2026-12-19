import {
    DeleteObjectCommand,
    GetObjectCommand,
    NoSuchKey,
    PutObjectCommand,
    S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import sharp from "sharp";
import { ulid } from "ulid";
import { reportServerError } from "@app/analytics.server";

const types = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const maxBytes = 5 * 1024 * 1024;
const kinds = ["picture", "avatar", "cover"];

let s3: S3Client | undefined;

function bucket() {
    if (!process.env.BUCKET_ENDPOINT) {
        throw invalid("Image storage is not configured.", 503);
    }

    s3 ??= new S3Client({
        endpoint: process.env.BUCKET_ENDPOINT,
        region: process.env.BUCKET_REGION,
        credentials: {
            accessKeyId: process.env.BUCKET_ACCESS_KEY_ID!,
            secretAccessKey: process.env.BUCKET_SECRET_ACCESS_KEY!,
        },
        forcePathStyle: true,
        // Otherwise presigned URLs carry the checksum of an empty body.
        requestChecksumCalculation: "WHEN_REQUIRED",
    });

    return { s3, Bucket: process.env.BUCKET_NAME };
}

function invalid(message: string, status = 422) {
    return Response.json({ error: { message } }, { status });
}

// The browser PUTs the file to this temporary key. The signature fixes its type and size.
export async function uploadURL(userId: string, type: unknown, size: unknown) {
    if (typeof type !== "string" || !types.includes(type)) {
        throw invalid("Use a JPEG, PNG, GIF or WebP image.");
    }

    if (typeof size !== "number" || !Number.isInteger(size) || size < 1) {
        throw invalid("Choose an image.");
    }

    if (size > maxBytes) {
        throw invalid("Images can be up to 5 MB.");
    }

    const { s3, Bucket } = bucket();
    const key = `uploads/${userId}/${ulid()}`;

    const url = await getSignedUrl(
        s3,
        new PutObjectCommand({
            Bucket,
            Key: key,
            ContentType: type,
            ContentLength: size,
        }),
        {
            expiresIn: 600,
            signableHeaders: new Set(["content-type", "content-length"]),
        },
    );

    return { key, url };
}

// Re-encode the uploaded file, which drops metadata such as GPS location, and store the result.
// It returns the path that the API takes.
export async function store(userId: string, key: unknown, kind: unknown) {
    if (typeof key !== "string" || !new RegExp(`^uploads/${userId}/[0-9A-Z]{26}$`).test(key)) {
        throw invalid("Upload the image again.");
    }

    if (typeof kind !== "string" || !kinds.includes(kind)) {
        throw invalid("Choose what the image is for.");
    }

    const { s3, Bucket } = bucket();

    try {
        const object = await s3.send(new GetObjectCommand({ Bucket, Key: key }));

        return await save(userId, await object.Body!.transformToByteArray(), kind);
    } finally {
        await s3.send(new DeleteObjectCommand({ Bucket, Key: key }));
    }
}

export async function save(userId: string, input: Uint8Array, kind: string) {
    if (input.length > maxBytes) {
        throw invalid("Images can be up to 5 MB.");
    }

    let image = sharp(input, {
        animated: kind === "picture",
        autoOrient: true,
        limitInputPixels: 40_000_000,
    });

    let path;
    let output;

    try {
        const { format } = await image.metadata();

        if (!["jpeg", "png", "gif", "webp"].includes(format)) {
            throw invalid("Use a JPEG, PNG, GIF or WebP image.");
        }

        if (kind === "avatar") {
            image = image.resize(400, 400).jpeg({ quality: 85 });
            path = `avatars/${userId}/${ulid()}.jpg`;
        } else if (kind === "cover") {
            image = image.resize({ width: 400, withoutEnlargement: true }).jpeg({ quality: 85 });
            path = `covers/${userId}/${ulid()}.jpg`;
        } else {
            image = image.toFormat(format, format === "jpeg" ? { quality: 88 } : {});
            path = `${userId}/${ulid()}.${format === "jpeg" ? "jpg" : format}`;
        }

        output = await image.toBuffer({ resolveWithObject: true });
    } catch (error) {
        if (error instanceof Response) {
            throw error;
        }

        throw invalid("That image file looks damaged or is too large.");
    }

    const { s3, Bucket } = bucket();

    await s3.send(
        new PutObjectCommand({
            Bucket,
            Key: path,
            Body: output.data,
            ContentType: "image/" + output.info.format,
        }),
    );

    return {
        path,
        width: output.info.width,
        height: output.info.pageHeight ?? output.info.height,
    };
}

// Return the PNG stored at path, or render, store and return it.
// Without a bucket, or when the bucket fails, it still returns the rendered PNG.
export async function storedPNG(path: string, render: () => Promise<Uint8Array>) {
    if (!process.env.BUCKET_ENDPOINT) {
        return render();
    }

    const { s3, Bucket } = bucket();

    try {
        const object = await s3.send(new GetObjectCommand({ Bucket, Key: path }));

        return await object.Body!.transformToByteArray();
    } catch (error) {
        if (!(error instanceof NoSuchKey)) {
            reportServerError(error);
        }
    }

    const png = await render();

    try {
        await s3.send(
            new PutObjectCommand({ Bucket, Key: path, Body: png, ContentType: "image/png" }),
        );
    } catch (error) {
        reportServerError(error);
    }

    return png;
}

// Stored files never change, so browsers and CDNs keep them for a year.
export async function mediaFile(path: string) {
    if (path.startsWith("uploads/")) {
        return new Response("No such image.", { status: 404 });
    }

    const { s3, Bucket } = bucket();
    let object;

    try {
        object = await s3.send(new GetObjectCommand({ Bucket, Key: path }));
    } catch (error) {
        if (error instanceof NoSuchKey) {
            return new Response("No such image.", { status: 404 });
        }

        throw error;
    }

    return new Response(object.Body!.transformToWebStream(), {
        headers: {
            "Content-Type": object.ContentType || "application/octet-stream",
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    });
}
