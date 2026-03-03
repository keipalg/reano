import { useAuthStore } from "@/store/authStore";
import createClient from "@/utils/honoClient";
import { downloadAndCacheModel, getCachedModel } from "@/utils/modelCache";
import { useEffect, useState, forwardRef } from "react";

const DEFAULT_MODEL_ID = "05ccb035-65b6-4eba-98ca-175e9f93c587";
const DEFAULT_S3_PATH = "models/sven-sofa/charcoal-gray.glb";

interface ARViewProps {
    modelId?: string;
    modelPath?: string;
}

const ARArea = ({ modelId, modelPath }: ARViewProps) => {
    const {
        ViroARScene,
        ViroAmbientLight,
        ViroARPlaneSelector,
        ViroNode,
        ViroText,
        Viro3DObject,
    } = require("@reactvision/react-viro");

    const token = useAuthStore((state) => state.token);

    const [floorHeight, setFloorHeight] = useState(null);
    const [objectPos, setObjectPos] = useState([0, 0, -1]);
    const [objectRotation, setObjectRotation] = useState([0, 0, 0]);
    const [modelUri, setModelUri] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const effectiveModelId = modelId ?? DEFAULT_MODEL_ID;
    const effectiveModelPath = modelPath ?? DEFAULT_S3_PATH;

    useEffect(() => {
        const loadModel = async () => {
            if (!token) {
                // Use default local model if not authenticated
                setModelUri(null);
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            setError(null);

            try {
                // Check if we have a valid cached version
                const cachedPath = await getCachedModel(
                    effectiveModelId,
                    effectiveModelPath,
                );

                if (cachedPath) {
                    setModelUri(cachedPath);
                    setIsLoading(false);
                    return;
                }

                // Need to fetch signed URL and download
                const client = createClient(token);
                const response = await client.api.ar.model[":modelId"].$get({
                    param: { modelId: effectiveModelId },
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

                // Download and cache locally
                const downloaded = await downloadAndCacheModel(
                    effectiveModelId,
                    effectiveModelPath,
                    url,
                );

                if (downloaded) {
                    setModelUri(downloaded);
                } else {
                    throw new Error("Failed to download model");
                }
            } catch (err) {
                console.error("Error loading model:", err);
                setError(
                    err instanceof Error ? err.message : "Failed to load model",
                );
                // Fall back to default local model
                setModelUri(null);
            } finally {
                setIsLoading(false);
            }
        };

        loadModel();
    }, [token, effectiveModelId, effectiveModelPath]);

    const onPlaneSelected = (anchor: any) => {
        setFloorHeight(anchor.position[1]);
        setObjectPos([
            anchor.position[0],
            anchor.position[1],
            anchor.position[2],
        ]);
    };

    const onDrag = (newPostition: any) => {
        setObjectPos([newPostition[0], floorHeight, newPostition[2]]);
    };

    const onRotate = (rotationFactor: any) => {
        setObjectRotation((prev) => [prev[0], rotationFactor, prev[2]]);
    };

    const getModelSource = () => {
        if (modelUri) {
            // Use cached/downloaded model from filesystem
            return { uri: modelUri };
        }
        // Use default bundled model
        return require("/assets/models/stool.glb");
    };

    return (
        <ViroARScene>
            <ViroAmbientLight color="#FFFFFF" />
            {floorHeight === null ? (
                <ViroARPlaneSelector
                    minHeight={0.1}
                    minWidth={0.1}
                    onPlaneSelected={onPlaneSelected}
                />
            ) : (
                <ViroNode
                    position={[objectPos[0], floorHeight, objectPos[2]]}
                    rotation={[
                        objectRotation[0],
                        objectRotation[1],
                        objectRotation[2],
                    ]}
                    dragType="FixedToWorld"
                    onDrag={onDrag}
                    onRotate={(
                        _rotateState: number,
                        rotationFactor: number,
                        _source: number,
                    ) => {
                        onRotate(rotationFactor);
                    }}
                >
                    {isLoading ? (
                        <ViroText
                            text="Loading model..."
                            scale={[0.5, 0.5, 0.5]}
                            position={[0, 0.5, 0]}
                            style={{
                                fontFamily: "Arial",
                                fontSize: 30,
                                color: "#FFFFFF",
                            }}
                        />
                    ) : (
                        <Viro3DObject
                            source={getModelSource()}
                            type="GLB"
                            scale={[1, 1, 1]}
                        />
                    )}
                </ViroNode>
            )}
            {error && (
                <ViroText
                    text={`Error: ${error}`}
                    scale={[0.3, 0.3, 0.3]}
                    position={[0, 1.5, -2]}
                    style={{
                        fontFamily: "Arial",
                        fontSize: 20,
                        color: "#FF0000",
                    }}
                />
            )}
        </ViroARScene>
    );
};

const ARView = forwardRef<any, ARViewProps>((props, ref) => {
    const { ViroARSceneNavigator } = require("@reactvision/react-viro");

    return (
        <ViroARSceneNavigator
            ref={ref}
            initialScene={{ scene: () => <ARArea {...props} /> }}
            autofocus={true}
            videoQuality="high"
            shadowsEnabled={true}
            occlusionMode={"peopleOnly"}
            className="flex-1"
        />
    );
});

export default ARView;
