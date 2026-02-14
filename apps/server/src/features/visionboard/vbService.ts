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
import { and, eq, inArray, sql } from "drizzle-orm";
import type { NewVbInput, UpdatedVbInput } from "./vbValidation.js";

export class VbService {
    constructor(private readonly db: NeonDbTx) {}

    async getVBList(userId: string) {
        const vbList = await this.db
            .select()
            .from(vision_board)
            .where(eq(vision_board.userId, userId));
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

    async createVisionBoard(userId: string, newVbData: NewVbInput) {
        return await this.db.transaction(async (tx) => {
            /* insert vision_board */
            const [vb] = await tx
                .insert(vision_board)
                .values({
                    userId,
                    title: newVbData.title,
                    description: newVbData.description,
                    font: newVbData.font,
                    screenshotPath: newVbData.screenshotPath,
                })
                .returning({ id: vision_board.id });

            /* insert vb_color */
            const vbColorInserts = newVbData.colors.map((color) => ({
                vbId: vb.id,
                dominant: color.dominant,
                hexCode: color.hexCode,
            }));
            await tx.insert(vb_color).values(vbColorInserts);

            /* insert vb_image */
            const vbImageInserts = newVbData.images.map((image) => ({
                vbId: vb.id,
                imgPath: image.imagePath,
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
                width: keyword.width,
                height: keyword.height,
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

            if (Object.keys(updateVBFields).length > 0) {
                await tx
                    .update(vision_board)
                    .set(updateVBFields)
                    .where(
                        and(
                            eq(vision_board.userId, userId),
                            eq(vision_board.id, vbId),
                        ),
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
                                width: keyword.width,
                                height: keyword.height,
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
                            width: keyword.width,
                            height: keyword.height,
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
        });
    }
}
