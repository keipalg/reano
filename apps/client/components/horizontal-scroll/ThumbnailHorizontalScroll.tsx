import { ScrollView } from "react-native";
import ThumbnailCard, {
    ThumbnailCardProps,
} from "@/components/common/cards/ThumbnailCard";
import { Box } from "../ui/box";

type ThumbnailHorizontalScrollProps = {
    items?: ThumbnailCardProps[];
    cardWidth?: number;
};
const ThumbnailHorizontalScroll = ({
    items,
}: ThumbnailHorizontalScrollProps) => {
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {items?.map((item, index) => (
                <Box key={index} className="w-32 mr-4">
                    <ThumbnailCard
                        key={index}
                        title={item.title}
                        imageUrl={item.imageUrl}
                        onPress={item.onPress}
                    />
                </Box>
            ))}
        </ScrollView>
    );
};

export default ThumbnailHorizontalScroll;
