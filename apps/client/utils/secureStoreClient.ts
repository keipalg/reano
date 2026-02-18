import * as SecureStore from "expo-secure-store";

class SecureStoreClient {
    constructor() {}

    getValueFor = (key: string) => {
        return SecureStore.getItemAsync(key);
    };

    save = (key: string, value: string) => {
        return SecureStore.setItemAsync(key, value);
    };

    delete = (key: string) => {
        return SecureStore.deleteItemAsync(key);
    };
}

export default new SecureStoreClient();
