export const getArModelTypes = (filePath: string): "GLB" | "VRX" | "OBJ" => {
    const extension = filePath.split(".").pop()?.toLowerCase();
    switch (extension) {
        case "glb":
            return "GLB";
        case "vrx":
            return "VRX";
        case "obj":
            return "OBJ";
        default:
            throw new Error(`Unsupported 3D model format: ${extension}`);
    }
};
