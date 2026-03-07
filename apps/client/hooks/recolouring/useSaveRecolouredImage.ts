import { useAuthStore } from "@/store/authStore";
import { useRecolouringStore, type Surface } from "@/store/recolouringStore";
import createClient from "@/utils/honoClient";
import { Skia } from "@shopify/react-native-skia";
import { useMutation } from "@tanstack/react-query";
import { useRecolouredImageStore } from "@/store/recolouredImageStore";
import { downloadAndCacheRecolouredImage } from "@/utils/recolouredImageCache";
import * as FileSystem from "expo-file-system/legacy";

type SaveParams = {
    // When set, promotes the existing temp S3 file to permanent storage.
    // When null, composites the overlay client-side with Skia and uploads the result.
    enhancedTempPath: string | null;
    imageUri: string;
    maskBase64: string | null;
    colorHex: string;
    area: Surface;
    maskOpacity: number;
};

function hexToRgb(hex: string): [number, number, number] {
    const h = hex.replace("#", "");
    return [
        parseInt(h.slice(0, 2), 16) / 255,
        parseInt(h.slice(2, 4), 16) / 255,
        parseInt(h.slice(4, 6), 16) / 255,
    ];
}

async function flattenOverlay(
    imageUri: string,
    maskBase64: string | null,
    colorHex: string,
    maskOpacity: number,
): Promise<string> {
    // Load the original image at its native resolution.
    const imageBase64 = await FileSystem.readAsStringAsync(imageUri, {
        encoding: FileSystem.EncodingType.Base64,
    });
    const origImage = Skia.Image.MakeImageFromEncoded(
        Skia.Data.fromBase64(imageBase64),
    );
    if (!origImage) throw new Error("Failed to load original image into Skia");

    const imageW = origImage.width();
    const imageH = origImage.height();

    const surface = Skia.Surface.Make(imageW, imageH);
    if (!surface) throw new Error("Failed to create Skia offscreen surface");

    const canvas = surface.getCanvas();

    // Draw original image at 1:1 — no scaling needed since surface matches image dimensions.
    canvas.drawImage(origImage, 0, 0);

    // Draw the color overlay using the mask, scaled to cover the full image.
    if (maskBase64) {
        const maskImage = Skia.Image.MakeImageFromEncoded(
            Skia.Data.fromBase64(maskBase64),
        );
        if (maskImage) {
            const [r, g, b] = hexToRgb(colorHex);
            // prettier-ignore
            const colorMatrix = [
                r,           0, 0, 0, 0,
                g,           0, 0, 0, 0,
                b,           0, 0, 0, 0,
                maskOpacity, 0, 0, 0, 0,
            ];
            const paint = Skia.Paint();
            paint.setColorFilter(Skia.ColorFilter.MakeMatrix(colorMatrix));
            const maskSrc = Skia.XYWHRect(
                0,
                0,
                maskImage.width(),
                maskImage.height(),
            );
            const dst = Skia.XYWHRect(0, 0, imageW, imageH);
            canvas.drawImageRect(maskImage, maskSrc, dst, paint);
        }
    }

    // Capture the composed result and encode directly to base64 (no Buffer needed).
    const snapshot = surface.makeImageSnapshot();
    const base64 = snapshot.encodeToBase64();
    if (!base64) throw new Error("Failed to encode Skia snapshot to PNG");

    // Write to a cache file to be able to reference it as a local URI for upload.
    const tempUri = `${FileSystem.cacheDirectory}recoloured_${Date.now()}.png`;
    await FileSystem.writeAsStringAsync(tempUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
    });

    return tempUri;
}

export function useSaveRecolouredImage() {
    const token = useAuthStore((state) => state.token);
    const sceneId = useRecolouringStore((state) => state.sceneId);
    const addImage = useRecolouredImageStore((state) => state.addImage);
    const updateImageThumbnail = useRecolouredImageStore(
        (state) => state.updateImageThumbnail,
    );

    const {
        mutate: saveRecolouredImage,
        isPending,
        isError,
    } = useMutation({
        mutationFn: async ({
            enhancedTempPath,
            imageUri,
            maskBase64,
            colorHex,
            area,
            maskOpacity,
        }: SaveParams) => {
            const client = createClient(token ?? "");

            if (enhancedTempPath) {
                // Enhanced path: tell the server to promote the temp S3 file.
                const res = await client.api["recoloured-images"].$post({
                    form: {
                        tempPath: enhancedTempPath,
                        hexCode: colorHex,
                        area,
                        ...(sceneId ? { sceneId } : {}),
                    },
                });
                if (!res.ok)
                    throw new Error("[Save] Failed to save enhanced image");
                return res.json();
            }

            // Overlay path: flatten client-side at native image resolution, then upload.
            const tempUri = await flattenOverlay(
                imageUri,
                maskBase64,
                colorHex,
                maskOpacity,
            );

            try {
                const res = await client.api["recoloured-images"].$post({
                    form: {
                        file: {
                            uri: tempUri,
                            type: "image/png",
                            name: "recoloured.png",
                        } as unknown as File,
                        hexCode: colorHex,
                        area,
                        ...(sceneId ? { sceneId } : {}),
                    },
                });
                if (!res.ok)
                    throw new Error("[Save] Failed to save overlay image");
                return res.json();
            } finally {
                // Always clean up the temp cache file regardless of success or failure.
                await FileSystem.deleteAsync(tempUri, { idempotent: true });
            }
        },
        onSuccess: (data) => {
            if (!data?.record) return;
            // Add the new image immediately so the gallery updates without a sync.
            addImage({
                record: data.record,
                url: data.url ?? undefined,
                thumbnailUrl: data.url ?? undefined, // replaced by local file once cached
            });
            // Cache the thumbnail in background; update the store entry when done.
            if (data.url && data.record.path) {
                downloadAndCacheRecolouredImage(
                    data.record.id,
                    data.record.path,
                    data.url,
                )
                    .then((localUri) => {
                        if (localUri)
                            updateImageThumbnail(data.record.id, localUri);
                    })
                    .catch(() => {});
            }
        },
        onError: (e) => console.error("[Save]", e),
    });

    return { saveRecolouredImage, isPending, isError };
}
