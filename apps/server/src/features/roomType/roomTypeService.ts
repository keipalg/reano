import { type NeonDbTx } from "@reano/db";

export class RoomTypeService {
    constructor(private readonly db: NeonDbTx) {}

    async getRoomTypes() {
        return await this.db.query.roomTypeTable.findMany();
    }
}
