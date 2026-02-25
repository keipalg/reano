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
import { and, eq, inArray } from "drizzle-orm";
import {
    AllResultSchema,
    ColorsResultSchema,
    KeywordsResultSchema,
    TitleResultSchema,
    type AnalysisType,
    type Color,
    type NewVbInput,
    type UpdatedVbInput,
} from "./vbValidation.js";
import { openai } from "../../util/openai.js";
import { createStorage, type IStorageProvider } from "@reano/storage";
import { SCREENSHOT_DIR } from "../../constants/fileConstants.js";
import * as v from "valibot";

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
            .where(eq(vision_board.userId, userId));

        await Promise.all(
            vbList.map(async (vb) => {
                vb.screenshotPath = vb.screenshotPath
                    ? ((await this.getSignedScreenshotUrl(vb.id)) ?? null)
                    : null;
            }),
        );
        return vbList;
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

        const vbDetail = {
            ...vb,
            keywords: vbKeywords,
            colors: vbColors,
            images: vbImages,
            roomTypes: roomType,
        };

        return vbDetail;
    }

    async createVisionBoard(
        userId: string,
        screenshot: NewVbInput["screenshot"],
        images: NewVbInput["images"],
        roomTypeIds: NewVbInput["roomTypeIds"],
    ) {
        console.log("Received createVisionBoard request with data:", {
            screenshot,
            images,
            roomTypeIds,
        });

        return await this.db.transaction(async (tx) => {
            // Store screenshot in storage and get the path
            const path = await this.uploadVbScreenshot(
                userId,
                screenshot as File,
                "png",
            );
            const signedUrl = await this.getSignedScreenshotUrl(path);
            if (!signedUrl) {
                throw new Error("Failed to get signed URL for screenshot");
            }
            const analysis = await this.analyzeVb(signedUrl, "all");

            /* insert vision_board */
            const [vb] = await tx
                .insert(vision_board)
                .values({
                    userId,
                    title: analysis.title,
                    description: "",
                    font: "",
                    screenshotPath: path,
                })
                .returning({ id: vision_board.id });

            // insert vb_color
            const vbColorInserts = analysis.colors.map((color: Color) => ({
                vbId: vb.id,
                dominant: color.dominant,
                hexCode: color.hexCode,
            }));
            await tx.insert(vb_color).values(vbColorInserts);

            /* insert vb_image */
            const vbImageInserts = images.map((image) => ({
                vbId: vb.id,
                imgPath: image.uri,
                x: image.x,
                y: image.y,
                width: image.width,
                height: image.height,
                rotation: image.rotation,
                zIndex: image.zIndex,
            }));
            await tx.insert(vb_image).values(vbImageInserts);

            /* insert vb_keyword */
            const vbKeywordInserts = newVbData.keywords.map((keyword) => ({
                vbId: vb.id,
                keyword: keyword.keyword,
                x: keyword.x,
                y: keyword.y,
                fontSize: keyword.fontSize,
                rotation: keyword.rotation,
                zIndex: keyword.zIndex,
            }));
            await tx.insert(vb_keyword).values(vbKeywordInserts);

            /* insert vb_room_type */
            if (newVbData.selectedRoomTypeIds) {
                const vbRoomTypeInserts = newVbData.selectedRoomTypeIds.map(
                    (roomTypeId) => ({
                        vbId: vb.id,
                        roomTypeId,
                    }),
                );
                await tx.insert(vb_room_type).values(vbRoomTypeInserts);
            }

            /* insert new room types */
            if (newVbData.newRoomTypeNames) {
                const newRoomTypes = await Promise.all(
                    newVbData.newRoomTypeNames.map(async (name) => {
                        const [roomType] = await tx
                            .insert(roomTypeTable)
                            .values({ name })
                            .returning({ id: roomTypeTable.id });
                        return roomType;
                    }),
                );

                const newVbRoomTypeInserts = newRoomTypes.map((roomType) => ({
                    vbId: vb.id,
                    roomTypeId: roomType.id,
                }));
                await tx.insert(vb_room_type).values(newVbRoomTypeInserts);
            }

            return vb.id;
        });
    }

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

            if (updateData.title !== undefined) {
                updateVBFields.title = updateData.title;
            }
            if (updateData.description !== undefined) {
                updateVBFields.description = updateData.description;
            }
            if (updateData.font !== undefined) {
                updateVBFields.font = updateData.font;
            }
            if (updateData.screenshotPath !== undefined) {
                updateVBFields.screenshotPath = updateData.screenshotPath;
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
                // Handle Updates to existing images
                if (updateData.images.update !== undefined) {
                    for (const image of updateData.images.update) {
                        await tx
                            .update(vb_image)
                            .set({
                                imgPath: image.imagePath,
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
                if (updateData.images.insert !== undefined) {
                    const newImages = updateData.images.insert.map((image) => ({
                        vbId,
                        imgPath: image.imagePath,
                        x: image.x,
                        y: image.y,
                        width: image.width,
                        height: image.height,
                        rotation: image.rotation,
                        zIndex: image.zIndex,
                    }));
                    await tx.insert(vb_image).values(newImages);
                }
                // Handle Delete images
                if (updateData.images.delete !== undefined) {
                    await tx
                        .delete(vb_image)
                        .where(
                            and(
                                eq(vb_image.vbId, vbId),
                                inArray(vb_image.id, updateData.images.delete),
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
            // Insert New Room Types
            /* ---------------------- */
            if (updateData.newRoomTypeNames !== undefined) {
                /* Future Feature */
            }

            return vbId;
        });
    }

    async uploadVbScreenshot(
        userId: string,
        screenshotFile: File,
        fileExtension: string,
    ) {
        const path = `${SCREENSHOT_DIR}/${userId}/${Date.now()}.${fileExtension}`;
        const buffer = await screenshotFile.arrayBuffer();
        console.log("Uploading screenshot to storage with path:", path);
        await this.storage.upload(path, Buffer.from(buffer), {
            contentType: screenshotFile.type,
        });
        console.log(
            "Screenshot uploaded successfully, now updating VB record with path:",
            path,
        );

        return path;
    }

    async analyzeVb(signedUrl: string, type: AnalysisType) {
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
				Focus on style, material, and mood that can be used in product search.
				`;

        switch (type) {
            case "colors":
                jsonKeys = ["colors"];
                prompt += `Extract the 4 colors from this image and provide their hex codes. 
					The one of them should be the dominant color which is only one.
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
                prompt += `Extract exactly 3 keywords describing:
					- furniture style
					- material
					- overall feeling

					Also suggest one matching font from @expo-google-fonts.

					Return ONLY valid JSON in this format:
					{
						"keywords": ["keyword1", "keyword2", "keyword3"],
						"font": "FontName"
					}`;
                break;

            case "title":
                jsonKeys = ["title"];
                prompt += `Suggest a short and creative title for a vision board based on the style and feeling of this image.
						Return ONLY valid JSON in this format:
						{
							"title": "Vision Board Title"
						}
						`;
                break;

            case "all":
                jsonKeys = ["colors", "keywords", "title", "font"];
                prompt += `
					Extract exactly 4 colors from this image and provide their hex codes.
					One must be dominant (dominant: true).

					Extract exactly 3 keywords describing:
					- furniture style
					- material
					- overall feeling

					Suggest a short and creative title for the vision board.
					Also suggest one matching font from @expo-google-fonts.

					Return ONLY valid JSON in this format:
					{
					"colors": [
						{ "dominant": boolean, "hexCode": string }
					],
					"keywords": ["keyword1", "keyword2", "keyword3"],
					"title": "Vision Board Title",
					"font": "FontName"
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

        /* ---------------------- */
        // Store analysis result in DB
        /* ---------------------- */
        const parsed = JSON.parse(text);

        let validated: any;

        switch (type) {
            case "colors":
                validated = v.parse(parsed, ColorsResultSchema);
                break;
            case "keywords":
                validated = v.parse(parsed, KeywordsResultSchema);
                break;
            case "title":
                validated = v.parse(parsed, TitleResultSchema);
                break;
            case "all":
                validated = v.parse(parsed, AllResultSchema);
                break;
        }
        await this.db.transaction(async (tx) => {
            if (type === "colors" || type === "all") {
                // First, delete existing colors for this VB
                await tx.delete(vb_color).where(eq(vb_color.vbId, vbId));

                // Then, insert new colors from the analysis result
                const newColors = parsed.colors.map((color: any) => ({
                    vbId,
                    dominant: color.dominant,
                    hexCode: color.hexCode,
                }));
                await tx.insert(vb_color).values(newColors);
            }
            if (type === "keywords" || type === "all") {
                // First, delete existing keywords for this VB
                await tx.delete(vb_keyword).where(eq(vb_keyword.vbId, vbId));

                // Then, insert new keywords from the analysis result
                const newKeywords = parsed.keywords.map(
                    (keyword: string, index: number) => ({
                        vbId,
                        keyword,
                        x: 0,
                        y: 0,
                        width: 100,
                        height: 50,
                        fontSize: 16,
                        rotation: 0,
                        zIndex: index,
                    }),
                );
                await tx.insert(vb_keyword).values(newKeywords);
                await tx
                    .update(vision_board)
                    .set({ font: parsed.font })
                    .where(eq(vision_board.id, vbId));
            }
            if (type === "title" || type === "all") {
                await tx
                    .update(vision_board)
                    .set({ title: parsed.title })
                    .where(eq(vision_board.id, vbId));
            }
        });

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

    async getSignedScreenshotUrl(path: string) {
        if (path) {
            const signedUrl = await this.storage.getSignedUrl?.(path);
            return signedUrl;
        } else {
            throw new Error("screenshot not found");
        }
    }
}
