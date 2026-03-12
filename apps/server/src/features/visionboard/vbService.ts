import {
    roomTypeTable,
    vb_color,
    vb_image,
    vb_keyword,
    vb_room_type,
    vision_board,
    type NeonDbTx,
    type NewVisionBoard,
} from "@reano/db";
import { VisionBoardError } from "./vbError.js";
import { and, desc, eq, inArray } from "drizzle-orm";
import {
    AllResultSchema,
    ColorsResultSchema,
    KeywordsResultSchema,
    TitleResultSchema,
    type AnalysisType,
    type Color,
    type NewVbInput,
    type PresetColor,
    type PresetKeyword,
    type UpdatedVbInput,
} from "./vbValidation.js";
import { openai } from "../../util/openai.js";
import { createStorage, type IStorageProvider } from "@reano/storage";
import { SCREENSHOT_DIR } from "../../constants/fileConstants.js";
import * as v from "valibot";
import sharp from "sharp";

export class VbService {
    private storage: IStorageProvider;

    constructor(private readonly db: NeonDbTx) {
        const bucket = process.env.S3_BUCKET;
        const region = process.env.S3_REGION;
        if (!bucket || !region) {
            throw new Error("S3 bucket or region not set");
        }
        this.storage = createStorage(bucket, region);
    }

    async getVBList(userId: string) {
        const vbList = await this.db
            .select()
            .from(vision_board)
            .where(eq(vision_board.userId, userId))
            .orderBy(desc(vision_board.updatedAt));

        const queriedVbList = await Promise.all(
            vbList.map(async (vb) => {
                const vbRoomTypeIds = await this.db.query.vb_room_type.findMany(
                    {
                        where: eq(vb_room_type.vbId, vb.id),
                    },
                );

                const vbRoomTypes = await this.db.query.roomTypeTable.findMany({
                    where: inArray(
                        roomTypeTable.id,
                        vbRoomTypeIds.map((rt) => rt.roomTypeId),
                    ),
                });

                const signedPath = vb.screenshotPath
                    ? ((await this.getSignedUrl(vb.screenshotPath)) ?? null)
                    : null;

                return {
                    ...vb,
                    roomTypes: vbRoomTypes,
                    screenshotPath: signedPath,
                };
            }),
        );
        return queriedVbList;
    }

    async getVisionBoard(userId: string, vbId: string) {
        const [vb, vbKeywords, vbColors, vbImages, vbRoomTypes] =
            await Promise.all([
                this.db.query.vision_board.findFirst({
                    where: and(
                        eq(vision_board.userId, userId),
                        eq(vision_board.id, vbId),
                    ),
                }),
                this.db.query.vb_keyword.findMany({
                    where: eq(vb_keyword.vbId, vbId),
                }),
                this.db.query.vb_color.findMany({
                    where: eq(vb_color.vbId, vbId),
                }),
                this.db.query.vb_image.findMany({
                    where: eq(vb_image.vbId, vbId),
                }),
                this.db.query.vb_room_type.findMany({
                    where: eq(vb_room_type.vbId, vbId),
                }),
            ]);

        const vbRoomTypeIds = vbRoomTypes.map((rt) => rt.roomTypeId);
        const roomType = await this.db.query.roomTypeTable.findMany({
            where: inArray(roomTypeTable.id, vbRoomTypeIds),
        });

        if (!vb) {
            throw new VisionBoardError("Vision board not found");
        }

        const signedScreenshotUrl = vb.screenshotPath
            ? await this.getSignedUrl(vb.screenshotPath)
            : null;
        const signedImages = await Promise.all(
            vbImages.map(async (img) => {
                return {
                    ...img,
                    url: await this.getSignedUrl(img.imgPath),
                };
            }),
        );
        const vbDetail = {
            id: vb.id,
            userId: vb.userId,
            title: vb.title,
            description: vb.description,
            url: signedScreenshotUrl,
            keywords: vbKeywords,
            colors: vbColors,
            images: signedImages,
            roomTypes: roomType,
        };

        return vbDetail;
    }

    async createVisionBoard(
        userId: string,
        screenshotPath: string,
        imagePaths: string[],
        roomTypeIds: NewVbInput["roomTypeIds"],
        metaList: NewVbInput["images"],
    ) {
        const newVbid = await this.db.transaction(async (tx) => {
            const signedScreenshotUrl = await this.getSignedUrl(screenshotPath);
            console.log(
                "[VbService] Signed URL for screenshot:",
                signedScreenshotUrl,
            );
            if (!signedScreenshotUrl) {
                throw new Error("Failed to get signed URL for screenshot");
            }
            const signedImageUrls = await Promise.all(
                imagePaths.map((path) => this.getSignedUrl(path)),
            );
            if (signedImageUrls.includes(undefined)) {
                throw new Error(
                    "Failed to get signed URL for one or more images",
                );
            }
            const analysis = await this.analyzeVb(signedScreenshotUrl, "all");
            console.log("VB Analysis Result:", analysis);

            /* insert vision_board */
            const [vb] = await tx
                .insert(vision_board)
                .values({
                    userId,
                    title: analysis.title,
                    description: "",
                    font: "",
                    screenshotPath: screenshotPath,
                })
                .returning({ id: vision_board.id });
            console.log("[VbService] Inserted vision_board with ID:", vb.id);

            // insert vb_color
            const vbColorInserts = analysis.colors.map((color: Color) => ({
                vbId: vb.id,
                dominant: color.dominant,
                hexCode: color.hexCode,
            }));
            await tx.insert(vb_color).values(vbColorInserts);
            console.log("[VbService] Inserted vb_colors");

            /* insert vb_image */
            const vbImageInserts = metaList.map((image, index) => ({
                vbId: vb.id,
                imgPath: imagePaths[index],
                x: image.x,
                y: image.y,
                width: image.width,
                height: image.height,
                rotation: image.rotation,
                zIndex: image.zIndex,
            }));
            await tx.insert(vb_image).values(vbImageInserts);
            console.log("[VbService] Inserted vb_images");

            /* insert vb_keyword */
            const keywordMetas = [
                {
                    x: 60,
                    y: 370,
                    fontSize: 22,
                    rotation: 0.16,
                },
                {
                    x: 27,
                    y: 80,
                    fontSize: 28,
                    rotation: -0.3,
                },
                {
                    x: 200,
                    y: 200,
                    fontSize: 18,
                    rotation: 0.13,
                },
            ];
            const vbKeywordInserts = analysis.keywords.map(
                (keyword: string, index: number) => ({
                    vbId: vb.id,
                    keyword: keyword,
                    x: keywordMetas[index]?.x || 0,
                    y: keywordMetas[index]?.y || 0,
                    fontSize: keywordMetas[index]?.fontSize || 16,
                    rotation: keywordMetas[index]?.rotation || 0,
                    zIndex: index,
                }),
            );
            await tx.insert(vb_keyword).values(vbKeywordInserts);
            console.log("[VbService] Inserted vb_keywords");

            /* insert vb_room_type */
            if (roomTypeIds && roomTypeIds.length > 0) {
                const vbRoomTypeInserts = roomTypeIds.map((roomTypeId) => ({
                    vbId: vb.id,
                    roomTypeId,
                }));
                await tx.insert(vb_room_type).values(vbRoomTypeInserts);
                console.log("[VbService] Inserted vb_room_types");
            }

            return vb.id;
        });

        const vbDetail = await this.getVisionBoard(userId, newVbid);
        return vbDetail;
    }

    /**
     * Creates a new preset VisionBoard
     * @param userId
     * @param screenshotPath
     * @param imagePaths
     * @param metaList
     */
    async createPresetVisionBoard(
        userId: string,
        screenshotPath: string,
        imagePaths: string[],
        metaList: NewVbInput["images"],
        title: string,
        colors: PresetColor[],
        keywords: PresetKeyword[],
    ) {
        const newVbid = await this.db.transaction(async (tx) => {
            const signedScreenshotUrl = await this.getSignedUrl(screenshotPath);
            console.log(
                "[VbService] Signed URL for screenshot:",
                signedScreenshotUrl,
            );
            if (!signedScreenshotUrl) {
                throw new Error("Failed to get signed URL for screenshot");
            }
            const signedImageUrls = await Promise.all(
                imagePaths.map((path) => this.getSignedUrl(path)),
            );
            if (signedImageUrls.includes(undefined)) {
                throw new Error(
                    "Failed to get signed URL for one or more images",
                );
            }

            /* insert vision_board */
            const [vb] = await tx
                .insert(vision_board)
                .values({
                    userId,
                    title: title,
                    description: "",
                    font: "",
                    screenshotPath: screenshotPath,
                })
                .returning({ id: vision_board.id });
            console.log("[VbService] Inserted vision_board with ID:", vb.id);

            // insert vb_color
            const vbColorInserts = colors.map((color: Color) => ({
                vbId: vb.id,
                dominant: color.dominant,
                hexCode: color.hexCode,
            }));
            await tx.insert(vb_color).values(vbColorInserts);
            console.log("[VbService] Inserted vb_colors");

            /* insert vb_image */
            const vbImageInserts = metaList.map((image, index) => ({
                vbId: vb.id,
                imgPath: imagePaths[index],
                x: image.x,
                y: image.y,
                width: image.width,
                height: image.height,
                rotation: image.rotation,
                zIndex: image.zIndex,
            }));
            await tx.insert(vb_image).values(vbImageInserts);
            console.log("[VbService] Inserted vb_images");

            /* insert vb_keyword */
            const vbKeywordInserts = keywords.map((keyword: PresetKeyword) => ({
                vbId: vb.id,
                keyword: keyword.keyword,
                x: keyword.x,
                y: keyword.y,
                fontSize: keyword.fontSize,
                rotation: keyword.rotation,
                zIndex: keyword.zIndex,
            }));
            await tx.insert(vb_keyword).values(vbKeywordInserts);
            console.log("[VbService] Inserted vb_keywords");

            return vb.id;
        });

        const vbDetail = await this.getVisionBoard(userId, newVbid);
        return vbDetail;
    }

    /**
     *
     * @param userId
     * @param vbId
     * @param updateData
     * @returns
     */
    async updateVisionBoard(
        userId: string,
        vbId: string,
        updateData: UpdatedVbInput,
    ) {
        return await this.db.transaction(async (tx) => {
            /* ---------------------- */
            // Update VisionBoard
            /* ---------------------- */
            const updateVBFields: Partial<NewVisionBoard> = {};
            updateVBFields.updatedAt = new Date();

            if (updateData.title !== undefined) {
                updateVBFields.title = updateData.title;
            }
            if (updateData.description !== undefined) {
                updateVBFields.description = updateData.description;
            }
            if (updateData.font !== undefined) {
                updateVBFields.font = updateData.font;
            }

            // Verify the vision board belongs to this user
            const existingVb = await tx.query.vision_board.findFirst({
                where: and(
                    eq(vision_board.id, vbId),
                    eq(vision_board.userId, userId),
                ),
            });
            if (!existingVb) {
                throw new Error(
                    `Vision board not found or does not belong to user`,
                );
            }

            if (Object.keys(updateVBFields).length > 0) {
                const result = await tx
                    .update(vision_board)
                    .set(updateVBFields)
                    .where(
                        and(
                            eq(vision_board.userId, userId),
                            eq(vision_board.id, vbId),
                        ),
                    )
                    .returning({ id: vision_board.id });
                console.log(
                    "VB update result:",
                    result,
                    "fields:",
                    updateVBFields,
                );
            } else {
                console.log(
                    "No VB fields to update, updateData keys:",
                    Object.keys(updateData),
                );
            }
            /* ---------------------- */
            // Update vb_color
            /* ---------------------- */
            if (updateData.colors !== undefined) {
                // Handle Updates to existing colors
                if (updateData.colors.update !== undefined) {
                    for (const color of updateData.colors.update) {
                        await tx
                            .update(vb_color)
                            .set({
                                dominant: color.dominant,
                                hexCode: color.hexCode,
                            })
                            .where(
                                and(
                                    eq(vb_color.id, color.id),
                                    eq(vb_color.vbId, vbId),
                                ),
                            );
                    }
                }
                // Handle Insert new colors
                if (updateData.colors.insert !== undefined) {
                    const newColors = updateData.colors.insert.map((color) => ({
                        vbId,
                        dominant: color.dominant,
                        hexCode: color.hexCode,
                    }));
                    await tx.insert(vb_color).values(newColors);
                }
                // Handle Delete colors
                if (updateData.colors.delete !== undefined) {
                    await tx
                        .delete(vb_color)
                        .where(
                            and(
                                eq(vb_color.vbId, vbId),
                                inArray(vb_color.id, updateData.colors.delete),
                            ),
                        );
                }
            }

            /* ---------------------- */
            // Update vb_image
            /* ---------------------- */
            if (updateData.images !== undefined) {
                const imagePaths = updateData.imagePaths;
                // Handle Updates to existing images
                if (updateData.images.update !== undefined) {
                    for (const image of updateData.images.update) {
                        await tx
                            .update(vb_image)
                            .set({
                                x: image.x,
                                y: image.y,
                                width: image.width,
                                height: image.height,
                                rotation: image.rotation,
                                zIndex: image.zIndex,
                            })
                            .where(
                                and(
                                    eq(vb_image.id, image.id),
                                    eq(vb_image.vbId, vbId),
                                ),
                            );
                    }
                }
                // Handle Insert new images
                if (
                    updateData.images.insert !== undefined &&
                    imagePaths !== undefined
                ) {
                    const newImages = updateData.images.insert.map(
                        (image, index) => ({
                            vbId,
                            imgPath: imagePaths[index],
                            x: image.x,
                            y: image.y,
                            width: image.width,
                            height: image.height,
                            rotation: image.rotation,
                            zIndex: image.zIndex,
                        }),
                    );
                    await tx.insert(vb_image).values(newImages);
                }
                // Handle Delete images
                if (updateData.images.delete !== undefined) {
                    const imagesToDelete = await tx
                        .select()
                        .from(vb_image)
                        .where(
                            and(
                                eq(vb_image.vbId, vbId),
                                inArray(vb_image.id, updateData.images.delete),
                            ),
                        );

                    await tx
                        .delete(vb_image)
                        .where(
                            and(
                                eq(vb_image.vbId, vbId),
                                inArray(vb_image.id, updateData.images.delete),
                            ),
                        );

                    await Promise.all(
                        imagesToDelete.map((img) =>
                            img.imgPath
                                ? this.storage.delete(img.imgPath)
                                : Promise.resolve(),
                        ),
                    );
                }
            }

            /* ---------------------- */
            // Update vb_keyword
            /* ---------------------- */
            if (updateData.keywords !== undefined) {
                // Handle Updates to existing keywords
                if (updateData.keywords.update !== undefined) {
                    for (const keyword of updateData.keywords.update) {
                        await tx
                            .update(vb_keyword)
                            .set({
                                keyword: keyword.keyword,
                                x: keyword.x,
                                y: keyword.y,
                                fontSize: keyword.fontSize,
                                rotation: keyword.rotation,
                                zIndex: keyword.zIndex,
                            })
                            .where(
                                and(
                                    eq(vb_keyword.id, keyword.id),
                                    eq(vb_keyword.vbId, vbId),
                                ),
                            );
                    }
                }
                // Handle Insert new keywords
                if (updateData.keywords.insert !== undefined) {
                    const newKeywords = updateData.keywords.insert.map(
                        (keyword) => ({
                            vbId,
                            keyword: keyword.keyword,
                            x: keyword.x,
                            y: keyword.y,
                            fontSize: keyword.fontSize,
                            rotation: keyword.rotation,
                            zIndex: keyword.zIndex,
                        }),
                    );
                    await tx.insert(vb_keyword).values(newKeywords);
                }
                // Handle Delete keywords
                if (updateData.keywords.delete !== undefined) {
                    await tx
                        .delete(vb_keyword)
                        .where(
                            and(
                                eq(vb_keyword.vbId, vbId),
                                inArray(
                                    vb_keyword.id,
                                    updateData.keywords.delete,
                                ),
                            ),
                        );
                }
            }

            /* ---------------------- */
            // Update selected room types
            /* ---------------------- */
            if (updateData.selectedRoomTypeIds !== undefined) {
                console.log(
                    "Updating room types for VB:",
                    vbId,
                    "New Room Type IDs:",
                    updateData.selectedRoomTypeIds,
                );
                // First, delete all existing associations for this VB
                await tx
                    .delete(vb_room_type)
                    .where(eq(vb_room_type.vbId, vbId));

                // Then, insert new associations based on the provided list
                if (updateData.selectedRoomTypeIds.length > 0) {
                    const newAssociations = updateData.selectedRoomTypeIds.map(
                        (roomTypeId) => ({
                            vbId,
                            roomTypeId,
                        }),
                    );
                    await tx.insert(vb_room_type).values(newAssociations);
                }
            }

            /* ---------------------- */
            // Update Screen Shot
            /* ---------------------- */
            if (updateData.screenshotPath !== undefined) {
                const current = await tx
                    .select()
                    .from(vision_board)
                    .where(eq(vision_board.id, vbId))
                    .limit(1);

                const oldScreenshotPath = current[0]?.screenshotPath ?? null;

                if (updateData.screenshotPath !== undefined) {
                    await tx
                        .update(vision_board)
                        .set({ screenshotPath: updateData.screenshotPath })
                        .where(eq(vision_board.id, vbId));
                }

                if (oldScreenshotPath) {
                    await this.storage.delete(oldScreenshotPath);
                }
            }

            /* ---------------------- */
            // Insert New Room Types
            /* ---------------------- */
            if (updateData.newRoomTypeNames !== undefined) {
                /* Future Feature */
            }

            return vbId;
        });
    }

    async uploadImages(
        userId: string,
        files: File[],
        fileExtension: string,
        storeDir: string,
    ) {
        console.log("[VbService] Buffering images:", storeDir);
        const imageBuffers = await Promise.all(
            files.map(async (file) => {
                const buffer = Buffer.from(await file.arrayBuffer());

                return {
                    buffer,
                    name: file.name.replace(/\.[^/.]+$/, ".png"),
                    type: "image/png",
                };
            }),
        );
        console.log("[VbService] Uploading images");
        const uploadedPaths = await Promise.all(
            imageBuffers.map(async (img, i) => {
                try {
                    const imgPath = `${storeDir}/${userId}/${Date.now()}-${i}.${fileExtension}`;
                    await this.storage.upload(imgPath, img.buffer, {
                        contentType: img.type,
                    });
                    return imgPath;
                } catch (error) {
                    console.error("Error uploading image:", error);
                    throw new Error("Failed to upload image");
                }
            }),
        );
        console.log("[VbService] Uploaded images", uploadedPaths);
        return uploadedPaths;
    }

    async analyzeVb(
        signedUrl: string,
        type: AnalysisType,
        vbId?: string,
        userId?: string,
    ) {
        /* ---------------------- */
        // Fetching VB data not to allow AI produce same content
        /* ---------------------- */
        let vb,
            vbKeywords,
            vbColors = null;

        if (vbId && userId) {
            const [fetchedVb, fetchedVbKeywords, fetchedVbColors] =
                await Promise.all([
                    this.db.query.vision_board.findFirst({
                        where: and(
                            eq(vision_board.userId, userId),
                            eq(vision_board.id, vbId),
                        ),
                    }),
                    this.db.query.vb_keyword.findMany({
                        where: eq(vb_keyword.vbId, vbId),
                    }),
                    this.db.query.vb_color.findMany({
                        where: eq(vb_color.vbId, vbId),
                    }),
                ]);
            if (!fetchedVb) {
                throw new Error("Vision board not found for analysis");
            }
            vb = fetchedVb;
            vbKeywords = fetchedVbKeywords;
            vbColors = fetchedVbColors;
        }

        /* ---------------------- */
        // Analysis with OpenAI
        /* ---------------------- */
        let jsonKeys: string[] = [];
        let prompt = `
				This image is part of a "Vision Board".
				A Vision Board is a collage of inspirational images and words
				used to help users find furniture that matches their desired style and mood.

				The extracted keywords should be useful for furniture search.
				Avoid overly abstract words.
				Focus home decoration style, material, and mood that can be used in product search.

                IMPORTANT:
                - Do NOT extract, or repeat any visible text from the image.
                - Ignore any words, quotes, brand names, or typography that appear in the image.
                - Do NOT perform OCR.
                - Generate results only from visual style, color, material, and atmosphere.
				`;

        switch (type) {
            case "colors":
                jsonKeys = ["colors"];
                prompt += `Extract the 4 colors from this image and provide their hex codes. 
					The one of them should be the dominant color which is only one.
                    ${vbColors ? vbColors.map((c) => ` - Do NOT use the color "${c.hexCode}"`).join("\n") : ""}

                    Return ONLY valid JSON. Do not include explanation. 
					{ 
						colors: [
							{ 
								"dominant": boolean, 
								"hexCode": string 
							}
						] 
					}`;

                break;

            case "keywords":
                jsonKeys = ["keywords", "font"];
                prompt += `
                    Focus on the largest and most visually prominent images in the collage.
                    Smaller accent images should be treated as supporting context only.

                    Extract exactly 3 home decoration style related keyword in this strict order:
                    - One home decoration style
                    - One material, texture
                    - One overall mood, tone

                    Rules:
                        - Each keyword must be a single word.
                        - Each must belong to a different category.
                        - The three keywords must be semantically distinct.
                        - Do NOT use synonyms or closely related words.
                        - Do NOT use, copy, rephrase, or derive from any text visible in the image.
                        - The output must NOT contain any words that appear in the image or close variations of them.
                        - Ignore all typography in the image.
                        ${vbKeywords ? vbKeywords.map((k) => ` - Do NOT use the word "${k.keyword}"`).join("\n") : ""}

                    Also suggest one matching font from @expo-google-fonts.

                    Return ONLY valid JSON in this format:
                    {
                        "keywords": ["style", "material", "mood"],
                        "font": "FontName"
                    }`;
                break;

            case "title":
                jsonKeys = ["title"];
                prompt += `
                    Focus on the largest and most visually prominent images in the collage.
                    Smaller accent images should be treated as supporting context only.

                    Suggest a short and creative title for a vision board based on the style and feeling of this image. Use home decoration styling terminology.
                    ${vb ? ` DO NOT use the same words ${vb.title}.` : ""}

                    Return ONLY valid JSON in this format:
						{
							"title": "Vision Board Title"
						}
						`;
                break;

            case "all":
                jsonKeys = ["colors", "keywords", "title", "font"];
                prompt += `
					Focus on the largest and most visually prominent images in the collage.
					Smaller accent images should be treated as supporting context only.

					Extract the following from the image:

                    1) Colors:
                    - Extract exactly 4 colors.
                    - Provide hex codes.
                    - Exactly ONE must have "dominant": true.
                    - The other three must have "dominant": false.
                    ${vbColors ? vbColors.map((c) => ` - Do NOT use the color "${c.hexCode}"`).join("\n") : ""}

                    2) Keywords:
                    Extract exactly 3 home decoration style related keyword in this strict order:
                    - One home decoration style 
                    - One material, texture
                    - One overall mood, tone

                    Rules for keywords:
                    - Each must be a single word.
                    - Each must belong to a different category.
                    - They must be semantically distinct.
                    - Do NOT use synonyms or closely related words.
                    ${vbKeywords ? vbKeywords.map((k) => ` - Do NOT use the word "${k.keyword}"`).join("\n") : ""}

                    3) Title:
                    - Suggest a short and creative title (max 4 words). Use home decoration terminology.
                    - The title must NOT contain any words visible in the image.
                    - Do NOT reuse any of the 3 keywords in the title.
                    ${vb ? ` - DO NOT use the same words as the existing title "${vb.title}" or any close variations.` : ""}

                    4) Font:
                    - Suggest one matching font from @expo-google-fonts.

                    GLOBAL RULES:
                    - Do NOT extract, copy, rephrase, or derive from any text visible in the image.
                    - Ignore all typography, quotes, slogans, or brand names.
                    - The output must NOT contain any words that appear in the image or close variations of them.
                    - If any rule is violated, regenerate before returning.
                    - Return ONLY valid JSON.
                    - Do NOT include explanation.

                    Return in this format:
                    {
                    "colors": [
                        { "dominant": boolean, "hexCode": string }
                    ],
                    "keywords": ["style", "material", "mood"],
                    "title": "Vision Board Title",
                    "font": "FontName"
                    }
					`;
                break;

            case "description":
                jsonKeys = ["description"];
                prompt += `
                    Write 1-2 sentences describing the interior style, materials, and mood visible in the image.
                    Focus on the largest and most visually prominent images in the collage.
                    Smaller accent images should be treated as supporting context only.
                    Use vocabulary that appears in furniture product descriptions (e.g. "natural oak veneer", "brushed brass hardware", "linen upholstery", "warm minimalism", "aged leather").
                    This description will be used to search for matching furniture — be specific and concrete about materials and finishes.
                    Do NOT copy any text visible in the image.

                    Return ONLY valid JSON in this format:
                    {
                        "description": "1-2 sentence style description"
                    }
                `;
                break;
        }

        const response = await openai.responses.create({
            model: "gpt-4.1-mini",
            input: [
                {
                    role: "user",
                    content: [
                        { type: "input_text", text: prompt },
                        {
                            type: "input_image",
                            image_url: signedUrl,
                            detail: "high",
                        },
                    ],
                },
            ],
            text: {
                format: {
                    type: "json_schema",
                    name: "vision_board_analysis",
                    schema: {
                        type: "object",
                        properties: jsonKeys.reduce(
                            (acc, key) => {
                                switch (key) {
                                    case "title":
                                    case "font":
                                        acc[key] = { type: "string" };
                                        break;
                                    case "keywords":
                                        acc[key] = {
                                            type: "array",
                                            items: { type: "string" },
                                        };
                                        break;
                                    case "colors":
                                        acc[key] = {
                                            type: "array",
                                            items: {
                                                type: "object",
                                                properties: {
                                                    dominant: {
                                                        type: "boolean",
                                                    },
                                                    hexCode: { type: "string" },
                                                },
                                                required: [
                                                    "dominant",
                                                    "hexCode",
                                                ],
                                                additionalProperties: false,
                                            },
                                        };
                                        break;
                                    default:
                                        acc[key] = { type: "string" };
                                }
                                return acc;
                            },
                            {} as Record<string, any>,
                        ),
                        required: jsonKeys,
                        additionalProperties: false,
                    },
                },
            },
        });

        const text = response.output_text;

        if (!text) {
            throw new Error("Unexpected OpenAI response format");
        }

        const parsed = JSON.parse(text);

        console.log("Parsed analysis result:", parsed);
        return parsed;
    }

    /**
     * Get all color palettes for a user's vision boards
     * @param userId - the ID of the user
     * @returns an array of board color palettes
     * @throws VisionBoardError if there is an issue retrieving the data
     */
    async getVbColorPalettes(userId: string) {
        try {
            const boards = await this.db
                .select({
                    id: vision_board.id,
                    title: vision_board.title,
                    hexCode: vb_color.hexCode,
                })
                .from(vision_board)
                .leftJoin(vb_color, eq(vb_color.vbId, vision_board.id))
                .where(eq(vision_board.userId, userId));

            const boardMap = new Map<
                string,
                { id: string; title: string; colors: string[] }
            >();
            for (const row of boards) {
                if (!boardMap.has(row.id)) {
                    boardMap.set(row.id, {
                        id: row.id,
                        title: row.title ?? "",
                        colors: [],
                    });
                }
                if (row.hexCode) {
                    boardMap.get(row.id)!.colors.push(row.hexCode);
                }
            }
            const palettes = Array.from(boardMap.values()).filter(
                // Filter out boards with no colors
                (b) => b.colors.length > 0,
            );
            console.log(
                "[VbService] Retrieved",
                palettes.length,
                "non-empty color palettes for user",
            );
            return palettes;
        } catch (error) {
            throw new VisionBoardError(
                "Failed to retrieve VisionBoard color palettes",
            );
        }
    }

    async getSignedUrl(path: string) {
        if (path) {
            const signedUrl = await this.storage.getSignedUrl?.(path);
            return signedUrl;
        } else {
            throw new Error("screenshot not found");
        }
    }

    /**
     * Delete a vision board and all its associated data (colors, keywords, images, room types).
     * @param userId - the ID of the user who owns the vision board
     * @param vbId - the ID of the vision board to delete
     * @returns void
     */
    async deleteVisionBoard(userId: string, vbId: string) {
        try {
            const images = await this.db
                .select()
                .from(vb_image)
                .where(eq(vb_image.vbId, vbId));
            const vb = await this.db
                .select()
                .from(vision_board)
                .where(eq(vision_board.id, vbId))
                .limit(1);

            await this.db.transaction(async (tx) => {
                await tx.delete(vb_color).where(eq(vb_color.vbId, vbId));
                await tx.delete(vb_keyword).where(eq(vb_keyword.vbId, vbId));
                await tx.delete(vb_image).where(eq(vb_image.vbId, vbId));
                await tx
                    .delete(vb_room_type)
                    .where(eq(vb_room_type.vbId, vbId));
                await tx
                    .delete(vision_board)
                    .where(
                        and(
                            eq(vision_board.id, vbId),
                            eq(vision_board.userId, userId),
                        ),
                    );
            });

            await Promise.all(
                images.map((img) =>
                    img.imgPath ? this.storage.delete(img.imgPath) : null,
                ),
            );

            if (vb[0]?.screenshotPath) {
                await this.storage.delete(vb[0].screenshotPath);
            }

            return {
                success: true,
                message: "VisionBoard deleted successfully",
            };
        } catch (error) {
            throw new VisionBoardError("Failed to delete VisionBoard");
        }
    }
}
