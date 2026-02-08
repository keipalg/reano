import { beforeEach, describe, expect, it, vi } from "vitest";
import { RecolouringService } from "./recolouringService.js";
import { generateMasksWithSegFormer } from "./segmentation.js";

vi.mock("./segmentation.js", () => ({
    generateMasksWithSegFormer: vi.fn(),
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
});
