import createClient from "./honoClient";
import { getPlatformFilePath } from "./filePath";

export type ScreenshotItem = {
    id: string;
    type: string;
    path: string;
    url: string;
    createdAt: string;
};

export type VideoItem = {
    id: string;
    type: string;
    path: string;
    url: string;
    createdAt: string;
};

export const fetchScreenshotsBySceneId = async (
    token: string,
    sceneId: string,
): Promise<ScreenshotItem[]> => {
    const client = createClient(token);
    const res = await client.api.ar.scene[":sceneId"].screenshots.$get({
        param: { sceneId },
    });
    if (!res.ok) throw new Error("Failed to fetch screenshots");
    const data = (await res.json()) as { screenshots: ScreenshotItem[] };
    return data.screenshots;
};

export const fetchVideosBySceneId = async (
    token: string,
    sceneId: string,
): Promise<VideoItem[]> => {
    const client = createClient(token);
    const res = await client.api.ar.scene[":sceneId"].videos.$get({
        param: { sceneId },
    });
    if (!res.ok) throw new Error("Failed to fetch videos");
    const data = (await res.json()) as { videos: VideoItem[] };
    return data.videos;
};

export const deleteScreenshot = async (
    token: string,
    screenshotId: string,
): Promise<void> => {
    const client = createClient(token);
    const res = await client.api.ar.screenshot[":screenshotId"].$delete({
        param: { screenshotId },
    });
    if (!res.ok) throw new Error("Failed to delete screenshot");
};

export const uploadVideo = async (
    token: string,
    sceneId: string,
    videoUri: string,
): Promise<{ id: string; url: string }> => {
    const client = createClient(token);
    const res = await client.api.ar.video.$post({
        form: {
            sceneId,
            file: {
                uri: getPlatformFilePath(videoUri),
                type: "video/mp4",
                name: `video_${Date.now()}.mp4`,
            } as unknown as File,
        },
    });
    if (!res.ok) throw new Error("Failed to upload video");
    return res.json() as Promise<{ id: string; url: string }>;
};

export const deleteVideo = async (
    token: string,
    videoId: string,
): Promise<void> => {
    const client = createClient(token);
    const res = await client.api.ar.screenshot[":screenshotId"].$delete({
        param: { screenshotId: videoId },
    });
    if (!res.ok) throw new Error("Failed to delete video");
};

export type RecolouredImageItem = {
    id: string;
    path: string;
    area: string | null;
    hexCode: string | null;
    createdAt: string;
    url: string;
};

export const fetchRecolouredImagesBySceneId = async (
    token: string,
    sceneId: string,
): Promise<RecolouredImageItem[]> => {
    const client = createClient(token);
    const res = await client.api.gallery.scene[":sceneId"].$get({
        param: { sceneId },
    });
    if (!res.ok) throw new Error("Failed to fetch recoloured images");
    const data = (await res.json()) as {
        recolouredImages: RecolouredImageItem[];
    };
    return data.recolouredImages;
};

export const deleteRecolouredImage = async (
    token: string,
    imageId: string,
): Promise<void> => {
    const client = createClient(token);
    const res = await client.api["recoloured-images"][":id"].$delete({
        param: { id: imageId },
    });
    if (!res.ok) throw new Error("Failed to delete recoloured image");
};

export const fetchSceneThumbnailSignedUrl = async (
    token: string,
    sceneId: string,
): Promise<string | null> => {
    const client = createClient(token);
    const res = await client.api.ar.scene[":sceneId"].thumbnail.$get({
        param: { sceneId },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { url: string };
    return data.url || null;
};

export type SceneItem = {
    id: string;
    title: string;
    vbId: string | null;
    roomType: string | null;
    thumbnailPath: string | null;
    createdAt: string;
    updatedAt: string;
};

export const fetchSceneById = async (
    token: string,
    sceneId: string,
): Promise<SceneItem | null> => {
    const client = createClient(token);
    const res = await client.api.ar.scene[":sceneId"].$get({
        param: { sceneId },
    });
    if (!res.ok) return null;
    return (await res.json()) as SceneItem;
};

export const deleteScene = async (
    token: string,
    sceneId: string,
): Promise<{ success: boolean; deletedCount: number }> => {
    const client = createClient(token);
    const res = await client.api.ar.scene[":sceneId"].$delete({
        param: { sceneId },
    });
    if (!res.ok) throw new Error("Failed to delete scene");
    return res.json() as Promise<{ success: boolean; deletedCount: number }>;
};

export const uploadSceneThumbnail = async (
    token: string,
    imageUri: string,
): Promise<{ path: string; url: string }> => {
    const client = createClient(token);
    const uploadUri = getPlatformFilePath(imageUri);

    const res = await client.api.ar["scene-thumbnail"].$post({
        form: {
            file: {
                uri: uploadUri,
                type: "image/png",
                name: `scene_thumbnail_${Date.now()}.png`,
            } as unknown as File,
        },
    });

    if (!res.ok) throw new Error("Failed to upload scene thumbnail");
    return res.json() as Promise<{ path: string; url: string }>;
};

export type PlacedFurnitureItem = {
    id: string;
    skuId: string | null;
    sceneId: string | null;
    positionX: number;
    positionY: number;
    positionZ: number;
    rotationX: number;
    rotationY: number;
    rotationZ: number;
    scale: number;
    createdAt: string;
    updatedAt: string;
};

export type PlacedFurnitureInput = {
    skuId: string;
    positionX: number;
    positionY: number;
    positionZ: number;
    rotationX: number;
    rotationY: number;
    rotationZ: number;
    scale: number;
};

export const fetchPlacedFurnitureBySceneId = async (
    token: string,
    sceneId: string,
): Promise<PlacedFurnitureItem[]> => {
    const client = createClient(token);
    const res = await client.api.ar.scene[":sceneId"]["placed-furniture"].$get({
        param: { sceneId },
    });
    if (!res.ok) throw new Error("Failed to fetch placed furniture");
    console.log("fetchPlacedFurnitureBySceneId response", res);
    const data = (await res.json()) as { furniture: PlacedFurnitureItem[] };
    return data.furniture;
};

export const savePlacedFurniture = async (
    token: string,
    sceneId: string,
    items: PlacedFurnitureInput[],
): Promise<{ success: boolean; count: number }> => {
    const client = createClient(token);
    const res = await client.api.ar.scene[":sceneId"]["placed-furniture"].$post(
        {
            param: { sceneId },
            json: { items },
        },
    );
    if (!res.ok) throw new Error("Failed to save placed furniture");
    return res.json() as Promise<{ success: boolean; count: number }>;
};
