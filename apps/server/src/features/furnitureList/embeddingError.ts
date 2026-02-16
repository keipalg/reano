export class EmbeddingError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "EmbeddingError";
    }
}
