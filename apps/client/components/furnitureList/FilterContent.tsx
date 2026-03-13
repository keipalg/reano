import Ionicons from "@expo/vector-icons/Ionicons";
import { Slider } from "@miblanchard/react-native-slider";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import BackButton from "@/components/common/button/BackButton";
import SecondaryButton from "@/components/common/button/SecondaryButton";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import ColorFilterSwatch from "@/components/common/filters/ColorFilterSwatch";
import FilterCheckbox from "@/components/common/filters/FilterCheckbox";
import AccordionRow from "@/components/common/AccordionRow";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { type FilterParams, useFilterStore } from "@/store/filterStore";
import { useAuthStore } from "@/store/authStore";
import {
    fetchFilterOptions,
    fetchRoomTypesWithCategories,
} from "@/utils/furnitureApi";

const MAX_PRICE = 5000;

const ROOM_TYPE_ORDER = [
    "Bedroom",
    "Living Room",
    "Dining Room",
    "Kitchen",
    "Bathroom",
    "Home Office",
    "Entryway",
    "Baby & Kids",
    "Home Decor",
];

export default function FilterContent({ onClose }: { onClose: () => void }) {
    const token = useAuthStore((state) => state.token);
    const activeFilters = useFilterStore();

    const [draft, setDraft] = useState<FilterParams>({
        categoryIds: activeFilters.categoryIds,
        brandIds: activeFilters.brandIds,
        colors: activeFilters.colors,
        minPrice: activeFilters.minPrice,
        maxPrice: activeFilters.maxPrice,
    });

    const [openSections, setOpenSections] = useState<Set<string>>(new Set());
    const [openRoomSections, setOpenRoomSections] = useState<Set<string>>(
        new Set(),
    );

    const { data: options, isLoading: optionsLoading } = useQuery({
        queryKey: ["filterOptions"],
        queryFn: () => fetchFilterOptions(token!),
        enabled: !!token,
    });

    const { data: roomTypes, isLoading: roomTypesLoading } = useQuery({
        queryKey: ["roomTypes"],
        queryFn: () => fetchRoomTypesWithCategories(token!),
        enabled: !!token,
    });

    const isLoading = optionsLoading || roomTypesLoading;

    function toggleSection(key: string) {
        setOpenSections((prev) => {
            const next = new Set(prev);
            if (next.has(key)) {
                next.delete(key);
            } else {
                next.add(key);
            }
            return next;
        });
    }

    function toggleRoomSection(roomId: string) {
        setOpenRoomSections((prev) => {
            const next = new Set(prev);
            if (next.has(roomId)) {
                next.delete(roomId);
            } else {
                next.add(roomId);
            }
            return next;
        });
    }

    function toggleId(field: "categoryIds" | "brandIds", id: string) {
        setDraft((prev) => {
            const current = new Set(prev[field]);
            if (current.has(id)) {
                current.delete(id);
            } else {
                current.add(id);
            }
            return { ...prev, [field]: Array.from(current) };
        });
    }

    function toggleAllIds(field: "categoryIds" | "brandIds", allIds: string[]) {
        setDraft((prev) => {
            const current = new Set(prev[field]);
            const allSelected = allIds.every((id) => current.has(id));
            if (allSelected) {
                for (const id of allIds) current.delete(id);
            } else {
                for (const id of allIds) current.add(id);
            }
            return { ...prev, [field]: Array.from(current) };
        });
    }

    function toggleColor(hex: string) {
        setDraft((prev) => {
            const current = new Set(prev.colors);
            if (current.has(hex)) {
                current.delete(hex);
            } else {
                current.add(hex);
            }
            return { ...prev, colors: Array.from(current) };
        });
    }

    function handleApply() {
        activeFilters.setFilters(draft);
        onClose();
    }

    function handleReset() {
        setDraft({
            categoryIds: [],
            brandIds: [],
            colors: [],
            minPrice: null,
            maxPrice: null,
        });
    }

    const minPrice = draft.minPrice ?? 0;
    const maxPrice = draft.maxPrice ?? MAX_PRICE;

    const brandIds = options?.brands.map((b) => b.id) ?? [];

    return (
        <View className="flex-1 px-6 bg-white">
            <BackButton onPress={onClose} />
            <SafeAreaView className="flex-1 bg-white">
                {/* Header */}
                <View className="px-4 mt-4 pt-2 pb-3">
                    <Heading className="text-center" size="md">
                        Filter
                    </Heading>
                </View>

                {isLoading ? (
                    <View className="flex-1 items-center justify-center">
                        <Text className="text-gray-400">Loading...</Text>
                    </View>
                ) : (
                    <ScrollView
                        className="flex-1 px-4"
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 16 }}
                    >
                        {/* Price Range */}
                        <AccordionRow
                            label="Price Range"
                            open={openSections.has("price")}
                            onToggle={() => toggleSection("price")}
                        >
                            <View className="mt-4">
                                <View className="flex-row justify-between mb-1">
                                    <Text size="sm" bold>
                                        C${minPrice.toLocaleString()}
                                    </Text>
                                    <Text size="sm" bold>
                                        C${maxPrice.toLocaleString()}
                                    </Text>
                                </View>
                                <Slider
                                    minimumValue={0}
                                    maximumValue={MAX_PRICE}
                                    step={50}
                                    value={[minPrice, maxPrice]}
                                    minimumTrackTintColor="#000"
                                    maximumTrackTintColor="#e5e7eb"
                                    thumbTintColor="#000"
                                    onValueChange={(values) => {
                                        const [newMin, newMax] = values as [
                                            number,
                                            number,
                                        ];
                                        setDraft((prev) => ({
                                            ...prev,
                                            minPrice: newMin,
                                            maxPrice: newMax,
                                        }));
                                    }}
                                />
                            </View>
                        </AccordionRow>

                        {/* Category — grouped by room type */}
                        <AccordionRow
                            label="Category"
                            count={draft.categoryIds.length}
                            open={openSections.has("category")}
                            onToggle={() => toggleSection("category")}
                        >
                            <View className="mt-3 gap-1">
                                {/* Room type sub-sections */}
                                {[...(roomTypes ?? [])]
                                    .sort((a, b) => {
                                        const ai = ROOM_TYPE_ORDER.indexOf(
                                            a.name,
                                        );
                                        const bi = ROOM_TYPE_ORDER.indexOf(
                                            b.name,
                                        );
                                        if (ai === -1 && bi === -1)
                                            return a.name.localeCompare(b.name);
                                        if (ai === -1) return 1;
                                        if (bi === -1) return -1;
                                        return ai - bi;
                                    })
                                    .map((room) => {
                                        const roomCategories =
                                            room.roomFurniture
                                                .map(
                                                    (rf) =>
                                                        rf.furnitureCategory,
                                                )
                                                .filter(
                                                    (
                                                        cat,
                                                        i,
                                                        arr,
                                                    ): cat is {
                                                        id: string;
                                                        name: string | null;
                                                    } =>
                                                        cat !== null &&
                                                        arr.findIndex(
                                                            (c) =>
                                                                c?.id ===
                                                                cat.id,
                                                        ) === i,
                                                );
                                        if (roomCategories.length === 0)
                                            return null;
                                        const roomCategoryIds =
                                            roomCategories.map((c) => c.id);
                                        const isRoomOpen =
                                            openRoomSections.has(room.id);
                                        return (
                                            <View
                                                key={room.id}
                                                className="mt-1"
                                            >
                                                <Pressable
                                                    onPress={() =>
                                                        toggleRoomSection(
                                                            room.id,
                                                        )
                                                    }
                                                    className="flex-row items-center justify-between py-2"
                                                >
                                                    <Text size="sm" bold>
                                                        {room.name}
                                                    </Text>
                                                    <Ionicons
                                                        name={
                                                            isRoomOpen
                                                                ? "chevron-up-outline"
                                                                : "chevron-down-outline"
                                                        }
                                                        size={16}
                                                        color="#6b7280"
                                                    />
                                                </Pressable>
                                                {isRoomOpen && (
                                                    <View className="pl-4 gap-3 mb-2">
                                                        {/* Select all for this room type */}
                                                        <Pressable
                                                            onPress={() =>
                                                                toggleAllIds(
                                                                    "categoryIds",
                                                                    roomCategoryIds,
                                                                )
                                                            }
                                                            className="flex-row items-center gap-3"
                                                        >
                                                            <FilterCheckbox
                                                                checked={
                                                                    roomCategoryIds.length >
                                                                        0 &&
                                                                    roomCategoryIds.every(
                                                                        (id) =>
                                                                            draft.categoryIds.includes(
                                                                                id,
                                                                            ),
                                                                    )
                                                                }
                                                            />
                                                            <Text size="sm">
                                                                All
                                                            </Text>
                                                        </Pressable>
                                                        {roomCategories.map(
                                                            (cat) => (
                                                                <Pressable
                                                                    key={cat.id}
                                                                    onPress={() =>
                                                                        toggleId(
                                                                            "categoryIds",
                                                                            cat.id,
                                                                        )
                                                                    }
                                                                    className="flex-row items-center gap-3"
                                                                >
                                                                    <FilterCheckbox
                                                                        checked={draft.categoryIds.includes(
                                                                            cat.id,
                                                                        )}
                                                                    />
                                                                    <Text size="sm">
                                                                        {
                                                                            cat.name
                                                                        }
                                                                    </Text>
                                                                </Pressable>
                                                            ),
                                                        )}
                                                    </View>
                                                )}
                                            </View>
                                        );
                                    })}
                            </View>
                        </AccordionRow>

                        {/* Brands */}
                        <AccordionRow
                            label="Brands"
                            count={draft.brandIds.length}
                            open={openSections.has("brands")}
                            onToggle={() => toggleSection("brands")}
                        >
                            <View className="mt-3 gap-3">
                                <Pressable
                                    onPress={() =>
                                        toggleAllIds("brandIds", brandIds)
                                    }
                                    className="flex-row items-center gap-3"
                                >
                                    <FilterCheckbox
                                        checked={
                                            brandIds.length > 0 &&
                                            brandIds.every((id) =>
                                                draft.brandIds.includes(id),
                                            )
                                        }
                                        variant="gray"
                                    />
                                    <Text size="sm" className="text-gray-500">
                                        Select all
                                    </Text>
                                </Pressable>

                                {options?.brands.map((brand) => (
                                    <Pressable
                                        key={brand.id}
                                        onPress={() =>
                                            toggleId("brandIds", brand.id)
                                        }
                                        className="flex-row items-center gap-3"
                                    >
                                        <FilterCheckbox
                                            checked={draft.brandIds.includes(
                                                brand.id,
                                            )}
                                        />
                                        <Text size="sm">{brand.name}</Text>
                                    </Pressable>
                                ))}
                            </View>
                        </AccordionRow>

                        {/* Colours — multi-select */}
                        <AccordionRow
                            label="Colours"
                            count={draft.colors.length}
                            open={openSections.has("colours")}
                            onToggle={() => toggleSection("colours")}
                            isLast
                        >
                            <View className="mt-3 flex-row flex-wrap gap-3">
                                {options?.colors.map((hex) => (
                                    <ColorFilterSwatch
                                        key={hex}
                                        color={hex}
                                        selected={draft.colors.includes(hex)}
                                        onPress={() => toggleColor(hex)}
                                    />
                                ))}
                            </View>
                        </AccordionRow>
                    </ScrollView>
                )}

                {/* Bottom action bar */}
                <View className="flex-row gap-3 px-4 py-3 ">
                    <SecondaryButton onPress={handleReset} className="flex-1">
                        Clear
                    </SecondaryButton>
                    <PrimaryButton onPress={handleApply} className="flex-1">
                        Apply
                    </PrimaryButton>
                </View>
            </SafeAreaView>
        </View>
    );
}
