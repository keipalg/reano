import ThumbnailGrid from "@/components/grid/ThumbnailGrid";
import { Box } from "@/components/ui/box";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

const sampleItems = [
    { title: "Scene 1" },
    { title: "Scene 2" },
    { title: "Scene 3" },
    { title: "Scene 4" },
];

const RecoloredImages = () => {
    return (
        <Box className="p-4">
            <Heading className="text-2xl font-bold mb-4">
                Recolored Images
            </Heading>
            <Text>Your saved AR spaces, images, and videos.</Text>
            <ThumbnailGrid items={sampleItems} columns={3} />
        </Box>
    );
};

export default RecoloredImages;
