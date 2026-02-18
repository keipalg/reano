import { useQuery } from "@tanstack/react-query";
import { SafeAreaView } from "react-native-safe-area-context";
import createClient from "@/utils/honoClient";
import { useAuthStore } from "@/store/authStore";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { Image } from "@/components/ui/image";

const SCREENSHOT_ID = "02b5153f-1325-406e-9700-d03e71db85be";

type screenshotResponse = {
    url: string;
};

const fetchScreenshotWithAuth = async (token: string) => {
    const client = createClient(token);
    const ssres = await client.api.ar.screenshot[":screenshotId"].$get({
        param: {
            screenshotId: SCREENSHOT_ID,
        },
    });

    if (!ssres.ok) {
        throw new Error("Network response was not ok");
    }
    return (await ssres.json()) as screenshotResponse;
};

export default function Gallery() {
    const token = useAuthStore((state) => state.token);

    const { data, isLoading, error } = useQuery({
        queryKey: ["ar", "screenshot", SCREENSHOT_ID],
        queryFn: () => fetchScreenshotWithAuth(token!),
        enabled: !!token,
    });

    return (
        <SafeAreaView>
            <Heading>Gallery</Heading>
            {isLoading && <Text>Loading...</Text>}
            {error && <Text>Error: {error.message}</Text>}
            {data && <Image source={{ uri: data.url }} size="xl" />}
        </SafeAreaView>
    );
}
