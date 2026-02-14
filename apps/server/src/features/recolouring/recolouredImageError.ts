export class RecolouredImageError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "RecolouredImageError";
    }
}
