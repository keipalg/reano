import apiClient from "./client";

export type MaskArea = "wall" | "floor";

export type GenerateMasksResponse = {
    masks: {
        wall: string | null;
        floor: string | null;
    };
};

export type SuggestColorsResponse = {
    colors: string[];
};

export type EnhanceImageResponse = {
    tempPath: string;
    url: string;
};

/**
 * POST /api/recolouring/generate-masks
 * Returns base64-encoded wall and floor mask PNGs.
 * @param imageBase64 - Raw base64 string (no data URI prefix) of a JPEG image.
 * @returns An object containing "wall" and "floor" properties,
 * each being a base64 PNG string or null if that area wasn't detected.
 */
export async function generateMasks(
    imageBase64: string,
): Promise<GenerateMasksResponse> {
    const formData = new FormData();
    formData.append("imageUrl", `data:image/jpeg;base64,${imageBase64}`);

    const response = await apiClient.post<GenerateMasksResponse>(
        "/api/recolouring/generate-masks",
        formData,
    );

    return response.data;
}

/**
 * POST /api/recolouring/suggest-colors
 * Returns 5 suggested hex colors based on the room's dominant tones.
 * @param imageBase64 - Raw base64 string (no data URI prefix) of a JPEG image.
 * @returns An object containing a "colors" property, which is an array
 * of 5 hex color strings.
 */
export async function suggestColors(
    imageBase64: string,
): Promise<SuggestColorsResponse> {
    const formData = new FormData();
    formData.append("imageUrl", `data:image/jpeg;base64,${imageBase64}`);

    const response = await apiClient.post<SuggestColorsResponse>(
        "/api/recolouring/suggest-colors",
        formData,
    );

    return response.data;
}

/**
 * POST /api/recolouring/enhance-image
 * Sends the image file, chosen color, and area to the server which uses
 * OpenAI image editing to produce a recoloured version.
 * @param imageUri - The local file:// URI from expo-image-picker.
 * @param colorHex - The target color in hex format (e.g. "#ffbbfc").
 * @param area - The area to recolour ("wall" or "floor").
 * @returns { tempPath, url } where url is a 1-hour signed S3 URL.
 */
export async function enhanceImage(
    imageUri: string,
    colorHex: string,
    area: MaskArea,
): Promise<EnhanceImageResponse> {
    const formData = new FormData();
    // React Native requires the file object format — using a blob from fetch()
    // on a file:// URI produces an empty or typeless blob in Hermes.
    formData.append("file", {
        uri: imageUri,
        type: "image/jpeg",
        name: "image.jpg",
    } as any);
    formData.append("colorHex", colorHex);
    formData.append("area", area);

    const response = await apiClient.post<EnhanceImageResponse>(
        "/api/recolouring/enhance-image",
        formData,
    );

    return response.data;
}
