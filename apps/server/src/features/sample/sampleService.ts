import { type NeonDbTx } from "@reano/db";

export class SampleService {
    constructor(private readonly db: NeonDbTx) {}

    async getSampleData() {
        return await this.db.query.sampleTable.findFirst();
    }
}
