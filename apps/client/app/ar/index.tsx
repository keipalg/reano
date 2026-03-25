import { useLocalSearchParams, useRouter } from "expo-router";
import * as Device from "expo-device";
import { useIsFocused } from "@react-navigation/native";

import FurnitureListBottomSheet from "@/components/furnitureList/furnitureListBottomSheet";
import { Text } from "@/components/ui/text";
import { Box } from "@/components/ui/box";
import { useRef, useState, useEffect, useCallback } from "react";
import { ActivityIndicator } from "react-native";
import ARView from "@/components/ar/arView";
import { useAuthStore } from "@/store/authStore";
import { useVisionBoardStore } from "@/store/visionBoardStore";
import {
    fetchSceneById,
    fetchPlacedFurnitureBySceneId,
    type SceneItem,
    type PlacedFurnitureItem,
} from "@/utils/galleryApi";
import BackButton from "@/components/common/button/BackButton";
import { useARFurnitureStore } from "@/store/arStore";
import { useFurnitureStore } from "@/store/furnitureStore";
import { ArObjectSelectedBottomSheet } from "@/components/ar/bottomsheet/ArObjectSelectedBottomSheet";
import { FurnitureModel } from "@/components/ar/atTypes";
import { getArModelTypes } from "@/components/ar/arModelTypes";
import BottomSheet from "@gorhom/bottom-sheet";
import type { FurnitureItem } from "@/components/furnitureList/types";
import { useFurnitureList } from "@/hooks/furniture/useFurnitureList";
import { ArGestureGuide } from "@/components/ar/ArGestureGuide";
import { useOnboardingStore } from "@/store/onboardingStore";
import ConfirmationModal from "@/components/common/modal/ConfirmationModal";
import { ArToolBar } from "@/components/ar/ArToolBar";
import { useSaveScene } from "@/hooks/ar/useSaveScene";
import { ArCameraControls } from "@/components/ar/ArCameraControls";

export default function ARScreen() {
    const { vbId, sceneId, roomType } = useLocalSearchParams<{
        vbId?: string;
        sceneId?: string;
        roomType?: string;
    }>();
    const navigatorRef = useRef<any>(null);
    const arEnabled = process.env.EXPO_PUBLIC_ENABLE_AR === "true";
    const token = useAuthStore((state) => state.token);
    const [scene, setScene] = useState<SceneItem | null>(null);
    const isFocused = useIsFocused();
    const hasSeenARGestureGuide = useOnboardingStore(
        (state) => state.hasSeenARGestureGuide,
    );
    const markARGestureGuideSeen = useOnboardingStore(
        (state) => state.markARGestureGuideSeen,
    );
    const clearAll = useARFurnitureStore((state) => state.clearAll);
    const setSelectedFurnitureItem = useFurnitureStore(
        (state) => state.setSelectedItem,
    );
    const placedItems = useARFurnitureStore((state) => state.placedItems);
    const addFurniture = useARFurnitureStore((state) => state.addFurniture);
    const replaceFurniture = useARFurnitureStore(
        (state) => state.replaceFurniture,
    );
    const removeFurniture = useARFurnitureStore(
        (state) => state.removeFurniture,
    );
    const isFurnitureSheetOpen = useARFurnitureStore(
        (state) => state.isFurnitureSheetOpen,
    );
    const setSelectedSkuId = useARFurnitureStore(
        (state) => state.setSelectedSkuId,
    );
    const loadingModels = useARFurnitureStore((state) => state.loadingModels);

    const hasInitialized = useRef(false);
    const router = useRouter();

    const { saveScene, createSceneIfNotExists, isSaving, hasFurniture } =
        useSaveScene(navigatorRef, scene, vbId, roomType);

    const objectSelectedSheetRef = useRef<BottomSheet>(null);
    const arCameraControlsRef = useRef<{ closePreview: () => void }>(null);
    const [selectedARItem, setSelectedARItem] = useState<FurnitureItem | null>(
        null,
    );
    const { items: furnitureItems } = useFurnitureList();
    const furnitureItemsRef = useRef(furnitureItems);
    useEffect(() => {
        furnitureItemsRef.current = furnitureItems;
    }, [furnitureItems]);

    function handleARVariantSelect(variant: FurnitureItem) {
        if (selectedARItem && variant.object_3d?.path) {
            const isPlaced = placedItems.some(
                (p) => p.skuId === selectedARItem.sku.id,
            );
            if (isPlaced) {
                const newModel: FurnitureModel = {
                    modelId: variant.object_3d.id,
                    modelType: getArModelTypes(variant.object_3d.path),
                    skuId: variant.sku.id,
                    scale: variant.object_3d.scale,
                    path: variant.object_3d.path,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0],
                };
                replaceFurniture(selectedARItem.sku.id, newModel);
            }
        }
        setSelectedARItem(variant);
    }

    useEffect(() => {
        if (isFocused && !hasInitialized.current) {
            hasInitialized.current = true;
            clearAll();
        }
    }, [isFocused, clearAll]);

    useEffect(() => {
        const loadPlacedFurniture = async () => {
            if (!sceneId || !token || !scene || furnitureItems.length === 0)
                return;

            try {
                const furniture = await fetchPlacedFurnitureBySceneId(
                    token,
                    sceneId,
                );
                if (furniture.length > 0) {
                    clearAll();
                    furniture.forEach((item: PlacedFurnitureItem) => {
                        if (item.skuId) {
                            const furnitureItem =
                                furnitureItemsRef.current.find(
                                    (f) => f.sku.id === item.skuId,
                                );

                            if (furnitureItem?.object_3d) {
                                const modelItem: FurnitureModel = {
                                    skuId: item.skuId,
                                    modelId: furnitureItem.object_3d.id,
                                    modelType: getArModelTypes(
                                        furnitureItem.object_3d.path,
                                    ),
                                    path: furnitureItem.object_3d.path,
                                    scale: item.scale,
                                    position: [
                                        item.positionX,
                                        item.positionY,
                                        item.positionZ,
                                    ],
                                    rotation: [
                                        item.rotationX,
                                        item.rotationY,
                                        item.rotationZ,
                                    ],
                                };
                                addFurniture(modelItem);
                            }
                        }
                    });
                }
            } catch (e) {
                console.error("Failed to load placed furniture:", e);
            }
        };

        loadPlacedFurniture();
    }, [scene, sceneId, token, furnitureItems, addFurniture, clearAll]);

    useEffect(() => {
        if (vbId) {
            useVisionBoardStore.getState().setSelectedVisionBoardId(vbId);
        }
    }, [vbId]);

    useEffect(() => {
        const loadScene = async () => {
            if (!sceneId || !token) return;
            try {
                const sceneData = await fetchSceneById(token, sceneId);
                if (sceneData) {
                    setScene(sceneData);
                    if (sceneData.vbId) {
                        useVisionBoardStore
                            .getState()
                            .setSelectedVisionBoardId(sceneData.vbId);
                    }
                }
            } catch (e) {
                console.error("Failed to load scene:", e);
            }
        };
        loadScene();
    }, [sceneId, token]);

    const [exitModalVisible, setExitModalVisible] = useState(false);
    const [resetModalVisible, setResetModalVisible] = useState(false);
    const [saveModalVisible, setSaveModalVisible] = useState(false);
    const [isPlaneDetected, setIsPlaneDetected] = useState(false);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);

    const handleBack = () => {
        if (isPreviewOpen) {
            arCameraControlsRef.current?.closePreview();
        } else {
            setExitModalVisible(true);
        }
    };

    const handleExitCancel = () => {
        router.back();
    };

    const handleExitConfirm = async () => {
        setExitModalVisible(false);

        if (!hasFurniture) {
            router.back();
            return;
        }

        await saveScene({ captureThumbnail: true });
        router.back();
    };

    const handleSaveScene = async () => {
        await saveScene({ captureThumbnail: true });
    };

    const handleReset = () => {
        if (!hasFurniture) return;
        setResetModalVisible(true);
    };

    const handleResetConfirm = () => {
        clearAll();
        setSelectedFurnitureItem(null);
        setSelectedARItem(null);
        setResetModalVisible(false);
    };

    const handleModelClick = (skuId: string) => {
        const clickedItem = furnitureItemsRef.current.find(
            (item) => item.sku.id === skuId,
        );
        if (clickedItem) {
            setSelectedARItem(clickedItem);
            setSelectedSkuId(skuId);
            objectSelectedSheetRef.current?.expand();
        }
    };

    const handleGestureGuideEnd = useCallback(() => {
        markARGestureGuideSeen();
    }, [markARGestureGuideSeen]);

    const handleObjectSelectedClose = useCallback(() => {
        objectSelectedSheetRef.current?.close();
        setSelectedARItem(null);
        setSelectedSkuId(null);
    }, [setSelectedSkuId]);

    const handlePlaneDetected = useCallback((detected: boolean) => {
        setIsPlaneDetected(detected);
    }, []);

    useEffect(() => {
        if (hasSeenARGestureGuide && !isPlaneDetected) {
            const timer = setTimeout(() => {
                handlePlaneDetected(true);
            }, 10000);
            return () => clearTimeout(timer);
        }
    }, [hasSeenARGestureGuide, isPlaneDetected, handlePlaneDetected]);

    const handleEmptySpaceClick = useCallback(() => {
        setSelectedARItem(null);
        setSelectedSkuId(null);
        objectSelectedSheetRef.current?.close();
    }, [setSelectedSkuId]);

    const handleModelDelete = useCallback(
        (skuId: string) => {
            removeFurniture(skuId);
            setSelectedSkuId(null);
            setSelectedARItem(null);
            objectSelectedSheetRef.current?.close();
        },
        [removeFurniture, setSelectedSkuId],
    );

    return (
        <Box className="flex-1 bg-gray-100 relative">
            <Box className="flex-1 bg-black relative">
                {arEnabled && Device.isDevice && isFocused ? (
                    <ARView
                        ref={navigatorRef}
                        onModelClick={handleModelClick}
                        onPlaneDetected={handlePlaneDetected}
                        onEmptySpaceClick={handleEmptySpaceClick}
                        onModelDelete={handleModelDelete}
                    />
                ) : (
                    <Box className="flex-1 justify-center items-center">
                        <Text className="text-white text-center mt-4">
                            AR View is only available on physical devices.
                        </Text>
                    </Box>
                )}
                {loadingModels.size > 0 && (
                    <Box className="absolute inset-0 bg-black/50 justify-center align-middle">
                        <ActivityIndicator size="large" color="#ffffff" />
                    </Box>
                )}
                {!isPlaneDetected && hasSeenARGestureGuide && (
                    <Box className="absolute inset-0" pointerEvents="none">
                        <ArGestureGuide hideContinueButton={true} />
                    </Box>
                )}
                {!isFurnitureSheetOpen && <BackButton onPress={handleBack} />}
                <ArCameraControls
                    ref={arCameraControlsRef}
                    navigatorRef={navigatorRef}
                    scene={scene}
                    createSceneId={createSceneIfNotExists}
                    isVisible={hasSeenARGestureGuide && isPlaneDetected}
                    onPreviewOpen={setIsPreviewOpen}
                />
            </Box>

            {!hasSeenARGestureGuide ? (
                <ArGestureGuide handleEnd={handleGestureGuideEnd} />
            ) : (
                isPlaneDetected && (
                    <>
                        {!isPreviewOpen && <FurnitureListBottomSheet />}

                        <ArObjectSelectedBottomSheet
                            sheetRef={objectSelectedSheetRef}
                            item={selectedARItem}
                            allItems={furnitureItems}
                            onVariantSelect={handleARVariantSelect}
                            onClose={handleObjectSelectedClose}
                        />
                        {!isFurnitureSheetOpen && !isPreviewOpen && (
                            <ArToolBar
                                onSaveScene={handleSaveScene}
                                onReset={handleReset}
                                isSaving={isSaving}
                            />
                        )}
                    </>
                )
            )}
            <ConfirmationModal
                showModal={exitModalVisible}
                setShowModal={setExitModalVisible}
                title="Unsaved Changes"
                text="Save your scene before leaving?"
                confirmLabel="Save & Exit"
                onConfirm={handleExitConfirm}
                onCancel={handleExitCancel}
            />
            <ConfirmationModal
                showModal={resetModalVisible}
                setShowModal={setResetModalVisible}
                title="Restart Your Room?"
                text="Start fresh with a clean space, your current design will be removed."
                confirmLabel="Confirm"
                onConfirm={handleResetConfirm}
            />
            <ConfirmationModal
                showModal={saveModalVisible}
                setShowModal={setSaveModalVisible}
                title="Save Your Room?"
                text="You’ll be able to reopen and edit this scene from your gallery."
                confirmLabel="Confirm"
                onConfirm={handleSaveScene}
            />
        </Box>
    );
}
