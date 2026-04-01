import { useARFurnitureStore } from "@/store/arStore";
import { useARDevStore } from "@/store/arDevStore";
import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import { downloadAndCacheModel, getCachedModel } from "@/utils/modelCache";
import React, {
    useEffect,
    useState,
    forwardRef,
    useCallback,
    useRef,
} from "react";

interface LoadedModel {
    id: string;
    skuId: string;
    uri: string | null;
    isLoading: boolean;
    error: string | null;
}

type ARAreaProps = {
    onModelClick: (skuId: string) => void;
    onPlaneDetected?: (detected: boolean) => void;
    onEmptySpaceClick?: () => void;
    onModelDelete?: (skuId: string) => void;
};

const ARArea = ({
    onModelClick,
    onPlaneDetected,
    onEmptySpaceClick,
    onModelDelete,
}: ARAreaProps) => {
    const {
        ViroARScene,
        ViroAmbientLight,
        ViroAmbientLightInfo,
        ViroARPlaneSelector,
        ViroARPlane,
        ViroQuad,
        ViroSpotLight,
        Viro3DObject,
        ViroMaterials,
        ViroNode,
    } = require("@reactvision/react-viro");

    const selectorRef = useRef<any>(null);
    const usePlaneSelector = useARDevStore((s) => s.useARPlaneSelector);

    ViroMaterials.createMaterials({
        selectionHighlight: {
            diffuseTexture: require("@/assets/images/ar/highlight/highlight.png"),
            lightingModel: "Constant",
        },
        deleteButton: {
            diffuseTexture: require("@/assets/images/ar/highlight/close-button.png"),
            lightingModel: "Constant",
        },
    });

    const token = useAuthStore((state) => state.token);
    const placedItems = useARFurnitureStore((state) => state.placedItems);
    const selectedSkuId = useARFurnitureStore((state) => state.selectedSkuId);
    const setModelLoading = useARFurnitureStore(
        (state) => state.setModelLoading,
    );

    const [loadedModels, setLoadedModels] = useState<Map<string, LoadedModel>>(
        new Map(),
    );
    const [modelPositions, setModelPositions] = useState<
        Map<string, [number, number, number]>
    >(new Map());
    const [modelRotations, setModelRotations] = useState<
        Map<string, [number, number, number]>
    >(new Map());
    const [ambientLightIntensity, setAmbientLightIntensity] =
        useState<number>(200);
    const [ambientLightColor, setAmbientLightColor] =
        useState<string>("#ffffff");
    const [isPlaneDetected, setIsPlaneDetected] = useState<boolean>(false);

    const startRotations = useRef<Map<string, number>>(new Map());

    const loadModel = useCallback(
        async (item: { modelId: string; skuId: string; path: string }) => {
            if (!token) {
                setLoadedModels((prev) => {
                    const next = new Map(prev);
                    next.set(item.modelId, {
                        id: item.modelId,
                        skuId: item.skuId,
                        uri: null,
                        isLoading: false,
                        error: null,
                    });
                    return next;
                });
                return;
            }

            setLoadedModels((prev) => {
                const next = new Map(prev);
                next.set(item.modelId, {
                    id: item.modelId,
                    skuId: item.skuId,
                    uri: null,
                    isLoading: true,
                    error: null,
                });
                return next;
            });
            setModelLoading(item.modelId, true);

            try {
                const cachedPath = await getCachedModel(
                    item.modelId,
                    item.path,
                );

                if (cachedPath) {
                    setLoadedModels((prev) => {
                        const next = new Map(prev);
                        next.set(item.modelId, {
                            id: item.modelId,
                            skuId: item.skuId,
                            uri: cachedPath,
                            isLoading: false,
                            error: null,
                        });
                        return next;
                    });
                    setModelLoading(item.modelId, false);
                    return;
                }

                const client = createClient(token);
                const response = await client.api.ar.model[":modelId"].$get({
                    param: { modelId: item.modelId },
                });

                if (!response.ok) {
                    throw new Error(
                        `Failed to fetch model: ${response.status}`,
                    );
                }

                const { url } = await response.json();

                if (!url) {
                    throw new Error("No signed URL returned from server");
                }

                const downloaded = await downloadAndCacheModel(
                    item.modelId,
                    item.path,
                    url,
                );

                if (downloaded) {
                    setLoadedModels((prev) => {
                        const next = new Map(prev);
                        next.set(item.modelId, {
                            id: item.modelId,
                            skuId: item.skuId,
                            uri: downloaded,
                            isLoading: false,
                            error: null,
                        });
                        return next;
                    });
                    setModelLoading(item.modelId, false);
                } else {
                    throw new Error("Failed to download model");
                }
            } catch (err) {
                console.error("Error loading model:", err);
                setLoadedModels((prev) => {
                    const next = new Map(prev);
                    next.set(item.modelId, {
                        id: item.modelId,
                        skuId: item.skuId,
                        uri: null,
                        isLoading: false,
                        error:
                            err instanceof Error
                                ? err.message
                                : "Failed to load model",
                    });
                    return next;
                });
                setModelLoading(item.modelId, false);
            }
        },
        [token, setModelLoading],
    );

    useEffect(() => {
        placedItems.forEach((item) => {
            if (!loadedModels.has(item.modelId)) {
                loadModel(item);
            }
        });

        const currentIds = new Set(placedItems.map((item) => item.modelId));
        loadedModels.forEach((_, id) => {
            if (!currentIds.has(id)) {
                setLoadedModels((prev) => {
                    const next = new Map(prev);
                    next.delete(id);
                    return next;
                });
                setModelPositions((prev) => {
                    const next = new Map(prev);
                    next.delete(id);
                    return next;
                });
                setModelRotations((prev) => {
                    const next = new Map(prev);
                    next.delete(id);
                    return next;
                });
            }
        });
    }, [placedItems, loadModel]);

    useEffect(() => {
        placedItems.forEach((item) => {
            if (!modelPositions.has(item.modelId)) {
                setModelPositions((prev) => {
                    const next = new Map(prev);
                    next.set(item.modelId, [0, 0.05, 0]);
                    return next;
                });
                setModelRotations((prev) => {
                    const next = new Map(prev);
                    next.set(item.modelId, [0, 0, 0]);
                    return next;
                });
            }
        });
    }, [placedItems]);

    const onDrag = (itemId: string, dragToPos: [number, number, number]) => {
        setModelPositions((prev) => {
            const next = new Map(prev);
            next.set(itemId, [dragToPos[0], 0.05, dragToPos[2]]);
            return next;
        });
    };

    const onRotate = (
        itemId: string,
        rotateState: number,
        rotationFactor: number,
    ) => {
        setModelRotations((prev) => {
            const next = new Map(prev);
            const current = next.get(itemId) || [0, 0, 0];

            if (rotateState === 1) {
                startRotations.current.set(itemId, current[1]);
            } else if (rotateState === 2) {
                const startRotation =
                    startRotations.current.get(itemId) ?? current[1];
                next.set(itemId, [
                    current[0],
                    startRotation + rotationFactor,
                    current[2],
                ]);
            }

            return next;
        });
    };

    const getModelSource = (uri: string | null) => {
        if (uri) {
            return { uri };
        }
        return require("/assets/models/stool.glb");
    };

    const handlePlaneAnchorFound = () => {
        if (!isPlaneDetected) {
            setIsPlaneDetected(true);
            onPlaneDetected?.(true);
        }
    };

    const handleEmptySpaceClick = () => {
        onEmptySpaceClick?.();
    };

    const renderChildren = () => (
        <>
            {placedItems.map((item) => {
                const loaded = loadedModels.get(item.modelId);
                const position = modelPositions.get(item.modelId) || [
                    0, 0.05, 0,
                ];
                const rotation = modelRotations.get(item.modelId) || [0, 0, 0];

                if (loaded?.error || loaded?.isLoading || !loaded) {
                    return null;
                }

                const highlightSize = 1;

                return (
                    <ViroNode
                        key={item.modelId}
                        position={position}
                        rotation={rotation}
                        dragType="FixedToWorld"
                        dragPlane={{
                            planePoint: [0, 0, 0],
                            planeNormal: [0, 1, 0],
                            maxDistance: 10,
                        }}
                        onDrag={(dragToPos: [number, number, number]) =>
                            onDrag(item.modelId, dragToPos)
                        }
                        onRotate={(
                            rotateState: number,
                            rotationFactor: number,
                        ) => {
                            onRotate(item.modelId, rotateState, rotationFactor);
                        }}
                    >
                        {item.skuId === selectedSkuId && (
                            <ViroQuad
                                position={[0, 0.02, 0]}
                                rotation={[-90, 0, 0]}
                                width={highlightSize}
                                height={highlightSize}
                                materials={["selectionHighlight"]}
                                opacity={0.6}
                                shadowCastingBitMask={0}
                                ignoreEventHandling={true}
                            />
                        )}
                        <Viro3DObject
                            source={getModelSource(loaded?.uri ?? null)}
                            position={[0, 0.05, 0]}
                            scale={[item.scale, item.scale, item.scale]}
                            type={item.modelType}
                            onClick={() => {
                                onModelClick(item.skuId);
                            }}
                        />
                        {item.skuId === selectedSkuId && onModelDelete && (
                            <ViroNode
                                position={[0, 1.0, 0]}
                                width={0.1}
                                height={0.1}
                                onClick={() => {
                                    console.log(
                                        "Deleting model with SKU ID:",
                                        item.skuId,
                                    );
                                    onModelDelete(item.skuId);
                                }}
                            >
                                <ViroQuad
                                    position={[0, 0, 0]}
                                    rotation={[-90, 0, 0]}
                                    width={0.1}
                                    height={0.1}
                                    materials={["deleteButton"]}
                                    transformBehaviors={["billboard"]}
                                    shadowCastingBitMask={0}
                                />
                            </ViroNode>
                        )}
                    </ViroNode>
                );
            })}
            <ViroQuad
                position={[0, 0, 0]}
                rotation={[-90, 0, 0]}
                width={50}
                height={50}
                arShadowReceiver={true}
            />
        </>
    );

    return (
        <ViroARScene
            onAmbientLightUpdate={(update: typeof ViroAmbientLightInfo) => {
                setAmbientLightColor(update.color);
                setAmbientLightIntensity(update.intensity / 5.0);
            }}
            anchorDetectionTypes={["PlanesHorizontal"]}
            onAnchorFound={(a: any) =>
                selectorRef.current?.handleAnchorFound(a)
            }
            onAnchorUpdated={(a: any) =>
                selectorRef.current?.handleAnchorUpdated(a)
            }
            onAnchorRemoved={(a: any) =>
                a && selectorRef.current?.handleAnchorRemoved(a)
            }
            onClick={() => {
                handleEmptySpaceClick();
            }}
        >
            <ViroAmbientLight
                color={ambientLightColor}
                intensity={ambientLightIntensity}
            />
            <ViroSpotLight
                innerAngle={60}
                outerAngle={90}
                direction={[0, -1, -0.2]}
                position={[0, 3, 1]}
                color="#ffffff"
                castsShadow={true}
                shadowMapSize={2048}
                shadowNearZ={2}
                shadowFarZ={20}
                shadowOpacity={0.7}
            />
            {usePlaneSelector ? (
                <ViroARPlaneSelector
                    ref={selectorRef}
                    alignment="Both"
                    onPlaneSelected={(anchor: any, tapPosition: any) => {
                        console.debug("Plane selected:", {
                            anchorId: anchor.anchorId,
                            tapPosition,
                        });
                        handlePlaneAnchorFound();
                        if (tapPosition) {
                            setModelPositions((prev) => {
                                const next = new Map(prev);
                                placedItems.forEach((item) => {
                                    next.set(item.modelId, [
                                        tapPosition[0],
                                        0.05,
                                        tapPosition[2],
                                    ]);
                                });
                                return next;
                            });
                        }
                    }}
                >
                    {renderChildren()}
                </ViroARPlaneSelector>
            ) : (
                <ViroARPlane
                    alignment="Horizontal"
                    onAnchorFound={(anchor: any) => {
                        console.debug("Plane found:", {
                            anchorId: anchor.anchorId,
                            width: anchor.width,
                            height: anchor.height,
                        });
                        handlePlaneAnchorFound();
                    }}
                    onAnchorUpdated={() => {}}
                    onAnchorRemoved={(anchor: any) => {
                        if (anchor) {
                            console.debug("Plane removed:", {
                                anchorId: anchor.anchorId,
                            });
                        } else {
                            console.debug("Plane removed: null");
                        }
                    }}
                >
                    {renderChildren()}
                </ViroARPlane>
            )}
        </ViroARScene>
    );
};

type ARViewProps = {
    onModelClick: (skuId: string) => void;
    onPlaneDetected?: (detected: boolean) => void;
    onEmptySpaceClick?: () => void;
    onModelDelete?: (skuId: string) => void;
};

const ARView = forwardRef(
    (
        {
            onModelClick,
            onPlaneDetected,
            onEmptySpaceClick,
            onModelDelete,
        }: ARViewProps,
        ref,
    ) => {
        const { ViroARSceneNavigator } = require("@reactvision/react-viro");
        const occlusionMode = useARDevStore((s) => s.occlusionMode);

        return (
            <ViroARSceneNavigator
                ref={ref}
                initialScene={{
                    scene: () => (
                        <ARArea
                            onModelClick={onModelClick}
                            onPlaneDetected={onPlaneDetected}
                            onEmptySpaceClick={onEmptySpaceClick}
                            onModelDelete={onModelDelete}
                        />
                    ),
                }}
                autofocus={true}
                videoQuality="high"
                pbrEnabled={true}
                shadowsEnabled={true}
                provider="none"
                worldAlignment="Gravity"
                occlusionMode={occlusionMode}
                className="flex-1"
            />
        );
    },
);

export default ARView;
