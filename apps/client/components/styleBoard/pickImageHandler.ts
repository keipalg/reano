import { localImage } from "@/store/styleBoardStore";
import { SaveFormat, ImageManipulator } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

const pickImageHandler = async (
    images: localImage[],
    setImages: (newImages: localImage[]) => void,
) => {
    try {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsMultipleSelection: true,
            quality: 1,
        });

        if (!result.canceled) {
            const imageItems = await Promise.all(
                result.assets.map(async (asset, index) => {
                    const ratio = asset.height / asset.width;
                    const initialWidth = 250;

                    const context = ImageManipulator.manipulate(asset.uri);
                    const renderedImage = await context.renderAsync();
                    const result = await renderedImage.saveAsync({
                        format: SaveFormat.PNG,
                    });

                    return {
                        file: {
                            uri: result.uri,
                            name: `image-${new Date()}-${index}.png`,
                            type: "image/png",
                        },
                        meta: {
                            id: result.uri,
                            x: Math.random() * 50,
                            y: Math.random() * 50,
                            width: initialWidth,
                            height: initialWidth * ratio,
                            rotation: 0,
                            zIndex: index,
                        },
                    };
                }),
            );
            const newImages = [...images, ...imageItems];
            setImages(newImages);
        }
    } catch (error) {
        console.error("Image picker error:", error);
    }
};

export default pickImageHandler;
