export class FurnitureListError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "FurnitureListError";
    }
}
