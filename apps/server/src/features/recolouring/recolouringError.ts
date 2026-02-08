export class RecolouringError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "RecolouringError";
    }
}
