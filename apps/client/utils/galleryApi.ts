import createClient from "./honoClient";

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
