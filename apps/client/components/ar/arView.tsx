import { useARFurnitureStore } from "@/store/arStore";
import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import { downloadAndCacheModel, getCachedModel } from "@/utils/modelCache";
import { useEffect, useState, forwardRef, useCallback, useRef } from "react";

interface LoadedModel {
    id: string;
    skuId: string;
    uri: string | null;
    isLoading: boolean;
    error: string | null;
}

type ARAreaProps = {
    onModelClick: (skuId: string) => void;
};

const ARArea = ({ onModelClick }: ARAreaProps) => {
    const {
        ViroARScene,
        ViroAmbientLight,
        ViroARPlaneSelector,
        ViroNode,
        ViroSpotLight,
        ViroText,
        Viro3DObject,
    } = require("@reactvision/react-viro");

    const token = useAuthStore((state) => state.token);
    const placedItems = useARFurnitureStore((state) => state.placedItems);
    const selectedPlane = useARFurnitureStore((state) => state.selectedPlane);
    const setSelectedPlane = useARFurnitureStore(
        (state) => state.setSelectedPlane,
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

    type CameraTransform = {
        position: [number, number, number];
        rotation: [number, number, number];
        forward: [number, number, number];
        up: [number, number, number];
    };
    const [cameraTransform, setCameraTransform] =
        useState<CameraTransform | null>(null);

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

            try {
                const cachedPath = await getCachedModel(item.skuId, item.path);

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
                    item.skuId,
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
            }
        },
        [token],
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
                let position: [number, number, number];
                let rotation: [number, number, number];

                if (cameraTransform) {
                    const distance = 1.5; // 1.5 m in front of camera
                    position = [
                        cameraTransform.position[0] +
                            cameraTransform.forward[0] * distance,
                        selectedPlane
                            ? selectedPlane.position[1]
                            : cameraTransform.position[1] - 1.5,
                        cameraTransform.position[2] +
                            cameraTransform.forward[2] * distance,
                    ];

                    // Calculate rotation to face camera
                    const dx = cameraTransform.position[0] - position[0];
                    const dz = cameraTransform.position[2] - position[2];
                    const angleY = Math.atan2(dx, dz) * (180 / Math.PI);
                    rotation = [0, angleY, 0];
                } else {
                    return;
                }

                setModelPositions((prev) => {
                    const next = new Map(prev);
                    next.set(item.modelId, position);
                    return next;
                });
                setModelRotations((prev) => {
                    const next = new Map(prev);
                    next.set(item.modelId, rotation);
                    return next;
                });
            }
        });
    }, [selectedPlane, placedItems, cameraTransform]);

    const onCameraTransformUpdate = (transform: CameraTransform) => {
        setCameraTransform(transform);
    };

    const onPlaneSelected = (anchor: any) => {
        const planePos: [number, number, number] = [
            anchor.position[0],
            anchor.position[1],
            anchor.position[2],
        ];
        setSelectedPlane({ position: planePos });
    };

    const onDrag = (itemId: string, newPosition: [number, number, number]) => {
        const floorHeight = selectedPlane?.position[1] ?? 0;
        setModelPositions((prev) => {
            const next = new Map(prev);
            next.set(itemId, [newPosition[0], floorHeight, newPosition[2]]);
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

    const showPlaneSelector = placedItems.length === 0;

    return (
        <ViroARScene onCameraTransformUpdate={onCameraTransformUpdate}>
            <ViroAmbientLight color="#FFFFFF" />
            <ViroSpotLight
                position={[2, 4, 3]}
                direction={[-0.5, -1, -1]}
                color="#ffffff"
                castsShadow={true}
                shadowOpacity={0.6}
                innerAngle={30}
                outerAngle={60}
            />
            {showPlaneSelector ? (
                <ViroARPlaneSelector
                    minHeight={0.1}
                    minWidth={0.1}
                    onPlaneSelected={onPlaneSelected}
                />
            ) : null}
            {placedItems.map((item) => {
                const loaded = loadedModels.get(item.modelId);
                const position = modelPositions.get(item.modelId) || [0, 0, 0];
                const rotation = modelRotations.get(item.modelId) || [0, 0, 0];

                return (
                    <ViroNode
                        key={item.modelId}
                        position={position}
                        rotation={rotation}
                        dragType="FixedToWorld"
                        onDrag={(newPos: [number, number, number]) =>
                            onDrag(item.modelId, newPos)
                        }
                        onRotate={(
                            rotateState: number,
                            rotationFactor: number,
                            _source: number,
                        ) => {
                            onRotate(item.modelId, rotateState, rotationFactor);
                        }}
                        onClick={() => {
                            onModelClick(item.skuId);
                        }}
                    >
                        {loaded?.isLoading ? (
                            <ViroText
                                text="Loading..."
                                scale={[0.3, 0.3, 0.3]}
                                position={[0, 0.3, 0]}
                                style={{
                                    fontFamily: "Arial",
                                    fontSize: 20,
                                    color: "#FFFFFF",
                                }}
                            />
                        ) : loaded?.error ? (
                            <ViroText
                                text={`Error: ${loaded.error}`}
                                scale={[0.2, 0.2, 0.2]}
                                position={[0, 0.3, 0]}
                                style={{
                                    fontFamily: "Arial",
                                    fontSize: 15,
                                    color: "#FF0000",
                                }}
                            />
                        ) : (
                            <Viro3DObject
                                source={getModelSource(loaded?.uri ?? null)}
                                type={item.modelType}
                                scale={[item.scale, item.scale, item.scale]}
                            />
                        )}
                    </ViroNode>
                );
            })}
        </ViroARScene>
    );
};

type ARViewProps = {
    onModelClick: (skuId: string) => void;
};

const ARView = forwardRef(({ onModelClick }: ARViewProps, ref) => {
    const { ViroARSceneNavigator } = require("@reactvision/react-viro");

    return (
        <ViroARSceneNavigator
            ref={ref}
            initialScene={{
                scene: () => <ARArea onModelClick={onModelClick} />,
            }}
            autofocus={true}
            videoQuality="high"
            shadowsEnabled={true}
            occlusionMode={"peopleOnly"}
            className="flex-1"
        />
    );
});

export default ARView;
