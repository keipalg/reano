import { Box } from "../ui/box";
import { Text } from "../ui/text";
import PrimaryButton from "../common/button/PrimaryButton";
import { Image } from "expo-image";
import { TouchableOpacity } from "react-native";
import { useState } from "react";

const imageScanRoom = require("@/assets/images/ar/gesture-guide/scan-room.webp");
const imageTapToPlace = require("@/assets/images/ar/gesture-guide/tap-to-place.webp");
const imageDragToMove = require("@/assets/images/ar/gesture-guide/drag-to-move.webp");
const imageRotate = require("@/assets/images/ar/gesture-guide/rotate.webp");

type Step = {
    image: string;
    imageAspectRatio: number;
    text: string;
};

const steps: Step[] = [
    {
        image: imageScanRoom,
        imageAspectRatio: 4 / 3,
        text: "Move phone to scan room",
    },
    {
        image: imageTapToPlace,
        imageAspectRatio: 1,
        text: "Tap to place furniture",
    },
    {
        image: imageDragToMove,
        imageAspectRatio: 5 / 3,
        text: "Drag to move furniture",
    },
    {
        image: imageRotate,
        imageAspectRatio: 1 / 1,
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
        <Box className="absolute inset-0 flex justify-between">
            {!hideContinueButton && (
                <TouchableOpacity
                    className="absolute top-12 right-4"
                    onPress={handleEnd}
                >
                    <Text className="text-reano-neutral-100 text-reano-body-secondary-regular font-semibold px-3">
                        Skip
                    </Text>
                </TouchableOpacity>
            )}
            <Box className="flex-1 flex-col items-center justify-center">
                <Image
                    source={step.image}
                    style={{
                        height: "40%",
                        aspectRatio: step.imageAspectRatio,
                    }}
                />
                <Text className="text-center text-xl font-medium">
                    {step.text}
                </Text>
            </Box>
            {!hideContinueButton && (
                <Box className="px-8 pb-32">
                    <PrimaryButton onPress={handleContinue}>
                        Continue
                    </PrimaryButton>
                </Box>
            )}
        </Box>
    );
};
