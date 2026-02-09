import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecolouringService } from "./recolouringService.js";
import { generateMasksWithSegFormer } from "./segmentation.js";
import { openai } from "../../util/openai.js";

vi.mock("./segmentation.js", () => ({
    generateMasksWithSegFormer: vi.fn(),
}));

vi.mock("../../util/openai.js", () => ({
    openai: {
        images: {
            edit: vi.fn(),
        },
    },
}));

describe("RecolouringService", () => {
    describe("generateMasks", () => {
        let service: RecolouringService;
        const FAKE_BUFFER = new ArrayBuffer(8);
        const FAKE_MASK = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ";

        beforeEach(() => {
            service = new RecolouringService();
            vi.clearAllMocks();
        });

        it("returns wall and floor masks when both are found", async () => {
            vi.mocked(generateMasksWithSegFormer).mockResolvedValue([
                {
                    mask: FAKE_MASK,
                    label: "wall",
                    score: 0.95,
                },
                {
                    mask: FAKE_MASK,
                    label: "floor",
                    score: 0.88,
                },
            ]);

            const result = await service.generateMasks(FAKE_BUFFER, "room.jpg");

            expect(result.wall).toBe(FAKE_MASK);
            expect(result.floor).toBe(FAKE_MASK);
        });

        it("returns null for floor when only wall is found", async () => {
            vi.mocked(generateMasksWithSegFormer).mockResolvedValue([
                {
                    mask: FAKE_MASK,
                    label: "wall",
                    score: 0.95,
                },
            ]);

            const result = await service.generateMasks(FAKE_BUFFER, "room.jpg");
            expect(result.wall).toBe(FAKE_MASK);
            expect(result.floor).toBeNull();
        });

        it("returns null for wall when only floor is found", async () => {
            vi.mocked(generateMasksWithSegFormer).mockResolvedValue([
                {
                    mask: FAKE_MASK,
                    label: "floor",
                    score: 0.95,
                },
            ]);

            const result = await service.generateMasks(FAKE_BUFFER, "room.jpg");
            expect(result.wall).toBeNull();
            expect(result.floor).toBe(FAKE_MASK);
        });

        it("throws error when neither wall nor floor is found", async () => {
            vi.mocked(generateMasksWithSegFormer).mockResolvedValue([
                {
                    mask: FAKE_MASK,
                    label: "ceiling",
                    score: 0.95,
                },
            ]);

            await expect(
                service.generateMasks(FAKE_BUFFER, "room.jpg"),
            ).rejects.toThrow(
                "Unable to find wall or floor segments in the image. Please ensure the image clearly shows walls and floors.",
            );
        });

        it("uses image/png mime type for .png files", async () => {
            vi.mocked(generateMasksWithSegFormer).mockResolvedValue([
                { mask: FAKE_MASK, label: "wall", score: 0.9 },
            ]);

            await service.generateMasks(FAKE_BUFFER, "room.png");

            expect(vi.mocked(generateMasksWithSegFormer)).toHaveBeenCalledWith(
                expect.stringContaining("data:image/png;base64,"),
            );
        });

        it("uses image/jpeg mime type for .jpg files", async () => {
            vi.mocked(generateMasksWithSegFormer).mockResolvedValue([
                { mask: FAKE_MASK, label: "floor", score: 0.9 },
            ]);

            await service.generateMasks(FAKE_BUFFER, "room.jpg");

            expect(vi.mocked(generateMasksWithSegFormer)).toHaveBeenCalledWith(
                expect.stringContaining("data:image/jpeg;base64,"),
            );
        });

        it("returns error when segmentation fails", async () => {
            vi.mocked(generateMasksWithSegFormer).mockRejectedValue(
                new Error("Segmentation failed"),
            );

            await expect(
                service.generateMasks(FAKE_BUFFER, "room.jpg"),
            ).rejects.toThrow("Segmentation failed");
        });

        it("returns error when unsupported file type is uploaded", async () => {
            await expect(
                service.generateMasks(FAKE_BUFFER, "room.gif"),
            ).rejects.toThrow("Unsupported file type: .gif");
        });
    });

    describe("enhanceImage", () => {
        let service: RecolouringService;
        const FAKE_IMAGE_B64 =
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
        const FAKE_FILE = new File(
            [Buffer.from(FAKE_IMAGE_B64, "base64")],
            "room.jpg",
            { type: "image/jpeg" },
        );

        beforeEach(() => {
            service = new RecolouringService();
            vi.clearAllMocks();
        });

        it("returns a valid Buffer when successful", async () => {
            vi.mocked(openai.images.edit).mockResolvedValue({
                created: Date.now(),
                data: [{ b64_json: FAKE_IMAGE_B64 }],
            });

            const result = await service.enhanceImage(
                FAKE_FILE,
                "#ffbbfc",
                "wall",
            );

            expect(result).toBeInstanceOf(Buffer);
            expect(result.toString("base64")).toBe(FAKE_IMAGE_B64);
        });

        it("throws error when OpenAI fails", async () => {
            vi.mocked(openai.images.edit).mockRejectedValue(
                new Error("OpenAI API error"),
            );

            await expect(
                service.enhanceImage(FAKE_FILE, "#ffbbfc", "wall"),
            ).rejects.toThrow("OpenAI API error");
        });

        it("includes correct area and color in prompt for floor", async () => {
            vi.mocked(openai.images.edit).mockResolvedValue({
                created: Date.now(),
                data: [{ b64_json: FAKE_IMAGE_B64 }],
            });

            await service.enhanceImage(FAKE_FILE, "#ffbbfc", "floor");

            const expectedPrompt =
                "Change the color of the floor to the color #ffbbfc. Do NOT change the wall, ceilings, bed, windows, doors, chairs, tables, decorations, or any other parts of the image.";

            const callArgs = vi.mocked(openai.images.edit).mock.calls[0][0];
            expect(callArgs.prompt).toBe(expectedPrompt);
        });

        it("includes correct area and color in prompt for wall", async () => {
            vi.mocked(openai.images.edit).mockResolvedValue({
                created: Date.now(),
                data: [{ b64_json: FAKE_IMAGE_B64 }],
            });

            await service.enhanceImage(FAKE_FILE, "#ee00ff", "wall");

            const expectedPrompt =
                "Change the color of the wall to the color #ee00ff. Do NOT change the floor, ceilings, bed, windows, doors, chairs, tables, decorations, or any other parts of the image.";

            const callArgs = vi.mocked(openai.images.edit).mock.calls[0][0];
            expect(callArgs.prompt).toBe(expectedPrompt);
        });
    });
});
