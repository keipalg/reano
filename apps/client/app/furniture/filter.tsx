import { useRouter } from "expo-router";

import FilterContent from "@/components/furnitureList/FilterContent";

export default function FilterScreen() {
    const router = useRouter();
    return <FilterContent onClose={() => router.back()} />;
}
