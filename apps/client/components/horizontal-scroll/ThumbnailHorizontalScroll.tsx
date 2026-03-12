import { ScrollView, StyleProp, ViewStyle } from "react-native";
import ThumbnailCard, {
    ThumbnailCardProps,
} from "@/components/common/cards/ThumbnailCard";
import { Box } from "../ui/box";

type ThumbnailHorizontalScrollProps = {
    items?: ThumbnailCardProps[];
    cardWidth?: number;
    style?: StyleProp<ViewStyle>;
};
const ThumbnailHorizontalScroll = ({
    items,
    style,
}: ThumbnailHorizontalScrollProps) => {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={style}
        >
            {items?.map((item, index) => (
                <Box key={index} className="w-36 mr-3">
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
