# @reano/storage

Minimal S3-only object storage provider for the monorepo. Exported API:

- `createStorage()` - factory that reads `S3_BUCKET` and `AWS_REGION` from env
- `S3Provider` - provider class
- Types exported from `src/types.ts`

Environment:

```
S3_BUCKET=my-bucket
AWS_REGION=us-east-1
STORAGE_PROVIDER=s3
```
