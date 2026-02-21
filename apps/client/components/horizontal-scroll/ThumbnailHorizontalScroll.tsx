import { ScrollView } from "react-native";
import ThumbnailCard, {
    ThumbnailCardProps,
} from "@/components/common/cards/ThumbnailCard";
import { HStack } from "@/components/ui/hstack";

type ThumbnailHorizontalScrollProps = {
    items?: ThumbnailCardProps[];
};
const ThumbnailHorizontalScroll = ({
    items,
}: ThumbnailHorizontalScrollProps) => {
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <HStack className="gap-4 w-40">
                {items?.map((item, index) => (
                    <ThumbnailCard
                        key={index}
                        title={item.title}
                        imageUrl={item.imageUrl}
                    />
                ))}
            </HStack>
        </ScrollView>
    );
};

export default ThumbnailHorizontalScroll;
