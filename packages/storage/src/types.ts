import { Readable } from "stream";

export type UploadInput = Buffer | Readable;

export interface UploadOptions {
    contentType?: string;
    metadata?: Record<string, string>;
}

export interface UploadResult {
    key: string;
    location?: string;
}

export interface SignedUrlOptions {
    expiresIn?: number;
    method?: "GET" | "PUT";
}

export interface IStorageProvider {
    upload(
        key: string,
        data: UploadInput,
        options?: UploadOptions,
    ): Promise<UploadResult>;
    get(key: string): Promise<Readable>;
    delete(key: string): Promise<void>;
    getSignedUrl?(key: string, opts?: SignedUrlOptions): Promise<string>;
}
