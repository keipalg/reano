export class VisionBoardError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "VisionBoardError";
    }
}
