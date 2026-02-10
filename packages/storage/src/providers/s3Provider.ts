import { Readable } from "stream";
import fs from "fs";
import path from "path";
import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import type {
    IStorageProvider,
    UploadInput,
    UploadOptions,
    UploadResult,
    SignedUrlOptions,
} from "../types.js";

export default class S3Provider implements IStorageProvider {
    private client: S3Client;
    private bucket: string;

    constructor(bucket: string, region?: string) {
        if (!bucket) throw new Error("S3 bucket name is required");
        this.bucket = bucket;
        this.client = new S3Client(region ? { region } : {});
    }

    /**
     * Uploads data to S3.
     * @param key
     * @param data
     * @param options
     * @returns
     */
    async upload(
        key: string,
        data: UploadInput,
        options?: UploadOptions,
    ): Promise<UploadResult> {
        let body: any;

        if (Buffer.isBuffer(data)) {
            body = data;
        } else {
            body = data as Readable;
        }

        await this.client.send(
            new PutObjectCommand({
                Bucket: this.bucket,
                Key: key,
                Body: body,
                ContentType: options?.contentType,
                Metadata: options?.metadata,
            }),
        );
        return { key, location: `s3://${this.bucket}/${key}` };
    }

    /**
     * Gets an object from S3 as a readable stream.
     * @param key
     * @returns
     */
    async get(key: string): Promise<Readable> {
        const res = await this.client.send(
            new GetObjectCommand({ Bucket: this.bucket, Key: key }),
        );
        if (!res.Body) throw new Error("No body returned from S3");
        return res.Body as unknown as Readable;
    }

    /**
     * Deletes an object from S3.
     * @param key
     */
    async delete(key: string): Promise<void> {
        await this.client.send(
            new DeleteObjectCommand({ Bucket: this.bucket, Key: key }),
        );
    }

    /**
     * Generates a pre-signed URL for the given key.
     * @param key
     * @param opts
     * @returns
     */
    async getSignedUrl(key: string, opts?: SignedUrlOptions): Promise<string> {
        const expiresIn = opts?.expiresIn ?? 3600;
        const cmd = new GetObjectCommand({ Bucket: this.bucket, Key: key });
        return getSignedUrl(this.client, cmd, { expiresIn });
    }
}
