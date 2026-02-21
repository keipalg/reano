import { Box } from "@/components/ui/box";
import { Image } from "@/components/ui/image";
import { Text } from "@/components/ui/text";

export type ThumbnailCardProps = {
    imageUrl?: string;
    link?: string;
    title: string;
};

const ThumbnailCard = ({ imageUrl, title }: ThumbnailCardProps) => {
    return (
        <Box className="w-full aspect-square bg-gray-200 rounded-md relative">
            <Image
                source={
                    imageUrl
                        ? imageUrl
                        : require("/assets/images/splash-icon.png")
                }
                alt="Sample Image"
                className="w-full h-full object-cover"
            ></Image>
            <Box className="absolute bottom-0 left-0 right-0 p-2">
                <Text className="">{title}</Text>
            </Box>
        </Box>
    );
};

export default ThumbnailCard;
