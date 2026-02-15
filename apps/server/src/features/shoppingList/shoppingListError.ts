export class ShoppingListError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "ShoppingListError";
    }
}
