import { Box } from "../ui/box";
import { Text } from "../ui/text";
import PrimaryButton from "../common/button/PrimaryButton";
import { Image } from "expo-image";
import { TouchableOpacity } from "react-native";
import { useState } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const imageScanRoom = require("@/assets/images/ar/gesture-guide/scan-room.webp");
const imageTapToPlace = require("@/assets/images/ar/gesture-guide/tap-to-place.webp");
const imageDragToMove = require("@/assets/images/ar/gesture-guide/drag-to-move.webp");
const imageRotate = require("@/assets/images/ar/gesture-guide/rotate.webp");

type Step = {
    image: string;
    text: string;
};

const steps: Step[] = [
    {
        image: imageScanRoom,
        text: "Move phone to scan room",
    },
    {
        image: imageTapToPlace,
        text: "Tap to place furniture",
    },
    {
        image: imageDragToMove,
        text: "Drag to move furniture",
    },
    {
        image: imageRotate,
        text: "Pinch to rotate furniture",
    },
];

type ArGestureGuideProps = {
    handleEnd?: () => void;
    hideContinueButton?: boolean;
};

export const ArGestureGuide = ({
    handleEnd,
    hideContinueButton = false,
}: ArGestureGuideProps) => {
    const { top } = useSafeAreaInsets();
    const [step, setStep] = useState<Step>(steps[0]);

    const handleContinue = () => {
        const currentIndex = steps.findIndex((s) => s === step);
        if (currentIndex < steps.length - 1) {
            setStep(steps[currentIndex + 1]);
        } else {
            handleEnd?.();
        }
    };

    return (
        <Box className="absolute inset-0">
            {!hideContinueButton && (
                <TouchableOpacity
                    className="absolute right-6"
                    style={{ top: top + 28 }}
                    onPress={handleEnd}
                >
                    <Text className="text-reano-neutral-100 text-reano-body-secondary-regular font-semibold px-3">
                        Skip
                    </Text>
                </TouchableOpacity>
            )}
            <Box className="absolute inset-0 flex items-center justify-center">
                <Box className="bg-reano-neutral-0/60 px-2 py-4 w-[80%] aspect-[4/3] rounded-2xl">
                    <Image source={step.image} style={{ flex: 1 }} />
                    <Text className="text-center text-xl font-medium">
                        {step.text}
                    </Text>
                </Box>
            </Box>
            {!hideContinueButton && (
                <Box className="absolute bottom-0 left-0 right-0 px-8 pb-32">
                    <PrimaryButton onPress={handleContinue}>
                        Continue
                    </PrimaryButton>
                </Box>
            )}
        </Box>
    );
};
