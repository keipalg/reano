import { SafeAreaView } from "react-native-safe-area-context";
import { Heading } from "@/components/ui/heading";
import FurnitureListBottomSheet from "@/components/furnitureList/furnitureListBottomSheet";

export default function FurnitureListScreen() {
    return (
        <SafeAreaView style={{ flex: 1 }}>
            <Heading>Replace to AR screen</Heading>
            <FurnitureListBottomSheet />
        </SafeAreaView>
    );
}
