export type FurnitureItem = {
    sku: {
        id: string;
        furnitureId: string | null;
        retailerId: string | null;
        name: string;
        width: string | null;
        height: string | null;
        depth: string | null;
        color: string | null;
        retailerPageUrl: string | null;
        price: string | null;
        styleTags: string[];
        embedding: number[] | null;
        createdAt: string;
        updatedAt: string;
    };
    furniture: {
        id: string;
        furnitureCtegoryId: string | null;
        brandId: string | null;
        name: string;
        description: string;
        createdAt: string;
        updatedAt: string;
    } | null;
    furniture_category: {
        id: string;
        name: string | null;
        midPriceRangeLow: string;
        midPriceRangeHigh: string;
        createdAt: string;
        updatedAt: string;
    } | null;
    brand: {
        id: string;
        name: string;
        websiteUrl: string | null;
        createdAt: string;
        updatedAt: string;
    } | null;
    retailer: {
        id: string;
        name: string;
        websiteUrl: string | null;
        createdAt: string;
        updatedAt: string;
    } | null;
    images: {
        id: string;
        skuId: string;
        path: string;
        createdAt: string;
        updatedAt: string;
    }[];
    object_3d: {
        id: string;
        skuId: string;
        path: string;
        scale: number;
        createdAt: string;
        updatedAt: string;
    } | null;
};
