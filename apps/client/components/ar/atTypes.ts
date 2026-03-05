export type FurnitureModel = {
    skuId: string;
    modelId: string;
    modelType: "GLB" | "VRX" | "OBJ";
    path: string;
    scale: number;
    position: [number, number, number];
    rotation: [number, number, number];
};
