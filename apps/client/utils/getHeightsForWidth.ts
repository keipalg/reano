import { Image } from "react-native";

export const getHeightForWidth = (
    uri: string,
    targetWidth: number,
): Promise<number> => {
    return new Promise((resolve, reject) => {
        Image.getSize(
            uri,
            (width, height) => {
                resolve(targetWidth * (height / width));
            },
            (err) => reject(err),
        );
    });
};

export const getHeightsForWidth = async (
    uris: string[],
    targetWidth: number,
) => {
    return Promise.all(uris.map((uri) => getHeightForWidth(uri, targetWidth)));
};
