import { View } from "react-native";
import { captureRef } from "react-native-view-shot";
import * as MediaLibrary from "expo-media-library";

/**
 * Captures a screenshot of the style board editor and optionally saves it to the device's camera roll.
 * @param isSaveLocal - Whether to save the captured screenshot to the device's camera roll.
 * @param editorRef - A ref to the style board editor view.
 * @returns The URI of the captured screenshot, or null if the capture failed.
 * @throws An error if the capture or save operation fails.
 */
const useStyleBoardCapture = () => {
    const captureStyleBoard = async (
        editorRef: React.RefObject<View | null>,
        isSaveLocal: boolean,
    ) => {
        try {
            if (!editorRef.current) return null;

            const tmpUri = await captureRef(editorRef.current, {
                format: "png",
                quality: 1,
                result: "tmpfile",
            });

            if (!tmpUri) return null;

            if (isSaveLocal) {
                const { status } = await MediaLibrary.requestPermissionsAsync();
                if (status === "granted") {
                    await MediaLibrary.createAssetAsync(tmpUri);
                }
            }

            return tmpUri;
        } catch (err) {
            console.error(err);
            return null;
        }
    };

    return { captureStyleBoard };
};

export default useStyleBoardCapture;
