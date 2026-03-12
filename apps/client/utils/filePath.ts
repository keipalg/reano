import { Platform } from "react-native";

export const getPlatformFilePath = (filePath: string) => {
    return Platform.OS === "android" && !filePath.startsWith("file://")
        ? "file://" + filePath
        : filePath;
};
