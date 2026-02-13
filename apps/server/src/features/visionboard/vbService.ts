import {
    roomTypeTable,
    vb_color,
    vb_image,
    vb_keyword,
    vb_room_type,
    vision_board,
    type NeonDbTx,
    type VbColor,
    type VbImage,
    type VbKeyword,
} from "@reano/db";
import { and, eq, inArray, sql } from "drizzle-orm";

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
}
