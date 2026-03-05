import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { View } from "react-native";

type Props = {
    title: string;
    description: string;
};

export default function EmptyState({ title, description }: Props) {
    return (
        <View
            className="rounded-2xl p-5 w-full bg-reano-neutral-20"
            style={{ minHeight: 154 }}
        >
            <Heading className="font-body text-reano-h2 text-reano-neutral-70 mb-2 pt-2">
                {title}
            </Heading>
            <Text className="font-body text-reano-body-secondary-regular text-reano-neutral-100 pt-2">
                {description}
            </Text>
        </View>
    );
}
