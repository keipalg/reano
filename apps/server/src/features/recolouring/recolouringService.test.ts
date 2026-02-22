import sharp from "sharp";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { openai } from "../../util/openai.js";
import { replicate } from "../../util/replicate.js";
import { RecolouringService } from "./recolouringService.js";

vi.mock("../../util/replicate.js", () => ({
    replicate: {
        run: vi.fn(),
    },
    SEGFORMER_MODEL: "simbrams/segformer-b5-finetuned-ade-640-640:mock",
}));

vi.mock("../../util/openai.js", () => ({
    openai: {
        images: {
            edit: vi.fn(),
        },
        chat: {
            completions: {
                create: vi.fn(),
            },
        },
    },
    OPENAI_IMAGE_EDIT_MODEL: "gpt-image-1.5",
    OPENAI_VISION_MODEL: "gpt-4o",
}));

const FAKE_SIGNED_URL = "https://s3.example.com/signed?token=abc";
const mockGetSignedUrl = vi.fn().mockResolvedValue(FAKE_SIGNED_URL);
const mockUpload = vi.fn().mockResolvedValue(undefined);

vi.mock("@reano/storage", () => ({
    createStorage: vi.fn(() => ({
        getSignedUrl: mockGetSignedUrl,
        upload: mockUpload,
    })),
}));

const FAKE_IMAGE_URI = "data:image/jpeg;base64,iVBORw0KGgoAAAANSUhEUgAAAAE=";
const FAKE_MASK = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ";
const FAKE_IMAGE_B64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

const makeJpegFile = (name = "room.jpg") =>
    new File([Buffer.from(FAKE_IMAGE_B64, "base64")], name, {
        type: "image/jpeg",
    });

// OpenAI always returns a 1024×1024 PNG — the crop math requires a real-sized buffer.
let fakeOpenAiOutputB64: string;

describe("RecolouringService", () => {
    let service: RecolouringService;

    beforeAll(async () => {
        const buf = await sharp({
            create: {
                width: 1024,
                height: 1024,
                channels: 3,
                background: { r: 200, g: 200, b: 200 },
            },
        })
            .png()
            .toBuffer();
        fakeOpenAiOutputB64 = buf.toString("base64");
    });

    beforeEach(() => {
        process.env.S3_BUCKET = "reano";
        process.env.S3_REGION = "us-west-2";
        service = new RecolouringService();
        vi.clearAllMocks();
    });

    describe("generateMasks", () => {
        it("returns wall and floor masks when both are found", async () => {
            vi.mocked(replicate.run).mockResolvedValue([
                { mask: FAKE_MASK, label: "wall", score: 0.95 },
                { mask: FAKE_MASK, label: "floor", score: 0.88 },
            ] as any);

            const result = await service.generateMasks(FAKE_IMAGE_URI);

            expect(result.wall).toBe(FAKE_MASK);
            expect(result.floor).toBe(FAKE_MASK);
        });

        it("returns null for floor when only wall is found", async () => {
            vi.mocked(replicate.run).mockResolvedValue([
                { mask: FAKE_MASK, label: "wall", score: 0.95 },
            ] as any);

            const result = await service.generateMasks(FAKE_IMAGE_URI);
            expect(result.wall).toBe(FAKE_MASK);
            expect(result.floor).toBeNull();
        });

        it("returns null for wall when only floor is found", async () => {
            vi.mocked(replicate.run).mockResolvedValue([
                { mask: FAKE_MASK, label: "floor", score: 0.95 },
            ] as any);

            const result = await service.generateMasks(FAKE_IMAGE_URI);
            expect(result.wall).toBeNull();
            expect(result.floor).toBe(FAKE_MASK);
        });

        it("throws error when neither wall nor floor is found", async () => {
            vi.mocked(replicate.run).mockResolvedValue([
                { mask: FAKE_MASK, label: "ceiling", score: 0.95 },
            ] as any);

            await expect(service.generateMasks(FAKE_IMAGE_URI)).rejects.toThrow(
                "Unable to find wall or floor segments in the image. Please ensure the image clearly shows walls and floors.",
            );
        });

        it("passes the image URI directly to Replicate when given a string", async () => {
            vi.mocked(replicate.run).mockResolvedValue([
                { mask: FAKE_MASK, label: "wall", score: 0.9 },
            ] as any);

            await service.generateMasks(FAKE_IMAGE_URI);

            expect(vi.mocked(replicate.run)).toHaveBeenCalledWith(
                expect.any(String),
                { input: { image: FAKE_IMAGE_URI } },
            );
        });

        it("converts a File to a data URI before calling Replicate", async () => {
            vi.mocked(replicate.run).mockResolvedValue([
                { mask: FAKE_MASK, label: "wall", score: 0.9 },
            ] as any);

            await service.generateMasks(makeJpegFile());

            expect(vi.mocked(replicate.run)).toHaveBeenCalledWith(
                expect.any(String),
                {
                    input: {
                        image: expect.stringContaining(
                            "data:image/jpeg;base64,",
                        ),
                    },
                },
            );
        });

        it("throws RecolouringError when Replicate segmentation fails", async () => {
            vi.mocked(replicate.run).mockRejectedValue(
                new Error("Replicate API error"),
            );

            await expect(service.generateMasks(FAKE_IMAGE_URI)).rejects.toThrow(
                "Failed to generate masks with Replicate API",
            );
        });
    });

    describe("enhanceImage", () => {
        const FAKE_USER_ID = "user-123";

        beforeEach(() => {
            mockUpload.mockClear();
            mockGetSignedUrl.mockClear();
        });

        it("returns tempPath and signed url when successful", async () => {
            vi.mocked(openai.images.edit).mockResolvedValue({
                created: Date.now(),
                data: [{ b64_json: fakeOpenAiOutputB64 }],
            });

            const result = await service.enhanceImage(
                makeJpegFile(),
                "#ffbbfc",
                "wall",
                FAKE_USER_ID,
            );

            expect(result.tempPath).toMatch(
                new RegExp(`^recolouring/temp/${FAKE_USER_ID}/\\d+\\.png$`),
            );
            expect(result.url).toBe(FAKE_SIGNED_URL);
        });

        it("uploads the recoloured buffer to the temp S3 path", async () => {
            vi.mocked(openai.images.edit).mockResolvedValue({
                created: Date.now(),
                data: [{ b64_json: fakeOpenAiOutputB64 }],
            });

            await service.enhanceImage(
                makeJpegFile(),
                "#ffbbfc",
                "wall",
                FAKE_USER_ID,
            );

            expect(mockUpload).toHaveBeenCalledWith(
                expect.stringContaining(`recolouring/temp/${FAKE_USER_ID}/`),
                expect.any(Buffer),
                { contentType: "image/png" },
            );
        });

        it("throws error when OpenAI fails", async () => {
            vi.mocked(openai.images.edit).mockRejectedValue(
                new Error("OpenAI API error"),
            );

            await expect(
                service.enhanceImage(
                    makeJpegFile(),
                    "#ffbbfc",
                    "wall",
                    FAKE_USER_ID,
                ),
            ).rejects.toThrow("OpenAI API error");
        });

        it("includes correct area and color in prompt for floor", async () => {
            vi.mocked(openai.images.edit).mockResolvedValue({
                created: Date.now(),
                data: [{ b64_json: fakeOpenAiOutputB64 }],
            });

            await service.enhanceImage(
                makeJpegFile(),
                "#ffbbfc",
                "floor",
                FAKE_USER_ID,
            );

            const callArgs = vi.mocked(openai.images.edit).mock.calls[0][0];
            expect(callArgs.prompt).toBe(
                "Change the color of the floor to the color #ffbbfc. Do NOT change the wall, ceilings, bed, windows, doors, chairs, tables, decorations, or any other parts of the image. All parts except from the floor color must remain exactly the same. Do NOT alter any details that are not related to the color change.",
            );
        });

        it("includes correct area and color in prompt for wall", async () => {
            vi.mocked(openai.images.edit).mockResolvedValue({
                created: Date.now(),
                data: [{ b64_json: fakeOpenAiOutputB64 }],
            });

            await service.enhanceImage(
                makeJpegFile(),
                "#ee00ff",
                "wall",
                FAKE_USER_ID,
            );

            const callArgs = vi.mocked(openai.images.edit).mock.calls[0][0];
            expect(callArgs.prompt).toBe(
                "Change the color of the wall to the color #ee00ff. Do NOT change the floor, ceilings, bed, windows, doors, chairs, tables, decorations, or any other parts of the image. All parts except from the wall color must remain exactly the same. Do NOT alter any details that are not related to the color change.",
            );
        });
    });

    describe("suggestColors", () => {
        it("returns an array of 5 color hex strings when successful", async () => {
            vi.mocked(openai.chat.completions.create).mockResolvedValue({
                choices: [
                    {
                        message: {
                            content:
                                "#e3dccb, #c8b68e, #a39381, #d8d1c3, #9c8b70",
                        },
                    },
                ],
            } as any);

            const result = await service.suggestColors(makeJpegFile());

            expect(result.colors).toHaveLength(5);
            result.colors.forEach((color) => {
                expect(color).toMatch(/^#[0-9a-fA-F]{6}$/);
            });
        });

        it("throws error when OpenAI fails", async () => {
            vi.mocked(openai.chat.completions.create).mockRejectedValue(
                new Error("OpenAI API error"),
            );

            await expect(service.suggestColors(makeJpegFile())).rejects.toThrow(
                "OpenAI API error",
            );
        });
    });
});
