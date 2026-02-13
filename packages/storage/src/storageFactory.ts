import S3Provider from "./providers/s3Provider.js";
import type { IStorageProvider } from "./types.js";

const createStorage = (bucket: string, region?: string): IStorageProvider => {
    if (!bucket) throw new Error("S3 bucket name is required");
    if (!region) throw new Error("AWS region is required");
    return new S3Provider(bucket, region);
};

export { createStorage };
