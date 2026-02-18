export class WishListError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "WishListError";
    }
}
