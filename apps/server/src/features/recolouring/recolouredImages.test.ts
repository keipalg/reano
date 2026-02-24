import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecolouredImageError } from "./recolouredImageError.js";
import { RecolouredImagesService } from "./recolouredImagesService.js";

// ======== Mocks ========================================================

vi.mock("../../util/dbClient.js", () => {
    const mockReturning = vi.fn();
    const mockWhereSelect = vi.fn();
    const mockDelete = vi.fn();

    return {
        db: {
            insert: vi.fn(() => ({
                values: vi.fn(() => ({ returning: mockReturning })),
            })),
            delete: mockDelete,
            select: vi.fn(() => ({
                from: vi.fn(() => ({ where: mockWhereSelect })),
            })),
            query: {
                recolouredImageTable: {
                    findFirst: vi.fn(),
                },
            },
            __mocks: { mockReturning, mockWhereSelect, mockDelete },
        },
    };
});

vi.mock("@reano/storage", () => ({
    createStorage: vi.fn(() => ({
        upload: vi.fn().mockResolvedValue({ key: "test-key" }),
        delete: vi.fn().mockResolvedValue(undefined),
        getSignedUrl: vi
            .fn()
            .mockResolvedValue("https://s3.example.com/signed-url"),
    })),
}));

// ======== Fixtures ========================================================

const FAKE_USER_ID = "user-uuid-1";
const FAKE_IMAGE_ID = "image-uuid-1";
const FAKE_SIGNED_URL = "https://s3.example.com/signed-url";

const FAKE_RECORD = {
    id: FAKE_IMAGE_ID,
    userId: FAKE_USER_ID,
    sceneId: null,
    path: "recoloured-images/user-uuid-1/1234567890.png",
    area: "wall",
    hexCode: "#FF5733",
    rgbValue: "255,87,51",
    pantoneCode: "PMS 172 C",
    pantoneName: "Orange",
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
};

async function getDbMocks() {
    const { db } = await import("../../util/dbClient.js");
    return (db as any).__mocks as {
        mockReturning: ReturnType<typeof vi.fn>;
        mockWhereSelect: ReturnType<typeof vi.fn>;
        mockDelete: ReturnType<typeof vi.fn>;
    };
}

async function getFindFirst() {
    const { db } = await import("../../util/dbClient.js");
    return db.query.recolouredImageTable.findFirst as ReturnType<typeof vi.fn>;
}

// ========================================================================

describe("RecolouredImagesService", () => {
    let service: RecolouredImagesService;

    beforeEach(() => {
        vi.clearAllMocks();
        process.env.S3_BUCKET = "test-bucket";
        process.env.S3_REGION = "us-east-1";
        service = new RecolouredImagesService();
    });

    describe("saveRecolouredImage", () => {
        it("returns the inserted record and a signed URL", async () => {
            const { mockReturning } = await getDbMocks();
            mockReturning.mockResolvedValue([FAKE_RECORD]);

            const result = await service.saveRecolouredImage({
                userId: FAKE_USER_ID,
                buffer: Buffer.from("fake"),
                contentType: "image/png",
                fileExtension: "png",
                area: "wall",
                hexCode: "#FF5733",
            });

            expect(result.record).toEqual(FAKE_RECORD);
            expect(result.url).toBe(FAKE_SIGNED_URL);
        });
    });

    describe("getRecolouredImageById", () => {
        it("returns the record and a signed URL when found", async () => {
            const findFirst = await getFindFirst();
            findFirst.mockResolvedValue(FAKE_RECORD);

            const result = await service.getRecolouredImageById(
                FAKE_USER_ID,
                FAKE_IMAGE_ID,
            );

            expect(result.record).toEqual(FAKE_RECORD);
            expect(result.url).toBe(FAKE_SIGNED_URL);
        });

        it("throws RecolouredImageError when not found", async () => {
            const findFirst = await getFindFirst();
            findFirst.mockResolvedValue(undefined);

            await expect(
                service.getRecolouredImageById(FAKE_USER_ID, FAKE_IMAGE_ID),
            ).rejects.toThrow(RecolouredImageError);
        });
    });

    describe("getRecolouredImages", () => {
        it("returns records with signed URLs", async () => {
            const { mockWhereSelect } = await getDbMocks();
            mockWhereSelect.mockResolvedValue([FAKE_RECORD]);

            const result = await service.getRecolouredImages(FAKE_USER_ID);

            expect(result).toHaveLength(1);
            expect(result[0].record).toEqual(FAKE_RECORD);
            expect(result[0].url).toBe(FAKE_SIGNED_URL);
        });

        it("returns an empty array when the user has no images", async () => {
            const { mockWhereSelect } = await getDbMocks();
            mockWhereSelect.mockResolvedValue([]);

            const result = await service.getRecolouredImages(FAKE_USER_ID);

            expect(result).toEqual([]);
        });
    });

    describe("deleteRecolouredImage", () => {
        it("resolves when the record is deleted", async () => {
            const { mockDelete } = await getDbMocks();
            mockDelete.mockReturnValue({
                where: vi.fn(() => ({
                    returning: vi.fn().mockResolvedValue([
                        { id: FAKE_IMAGE_ID, path: FAKE_RECORD.path },
                    ]),
                })),
            });

            await expect(
                service.deleteRecolouredImage(FAKE_USER_ID, FAKE_IMAGE_ID),
            ).resolves.toBeUndefined();
        });

        it("throws RecolouredImageError when not found", async () => {
            const { mockDelete } = await getDbMocks();
            mockDelete.mockReturnValue({
                where: vi.fn(() => ({
                    returning: vi.fn().mockResolvedValue([]),
                })),
            });

            await expect(
                service.deleteRecolouredImage(FAKE_USER_ID, FAKE_IMAGE_ID),
            ).rejects.toThrow(RecolouredImageError);
        });
    });
});
