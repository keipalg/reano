import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    StyleSheet,
    useWindowDimensions,
    Image,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
    generateMasks,
    suggestColors,
    enhanceImage,
} from "../src/api/recolouringApi";
import { useRecolouringStore } from "../src/store/recolouringStore";
import RecolouringCanvas from "../src/components/RecolouringCanvas";

const DEFAULT_COLORS = [
    "#E8D5C4",
    "#C4D4E8",
    "#D4E8C4",
    "#E8C4D4",
    "#E8E8C4",
    "#C4E8E8",
];

export default function RecolouringScreen() {
    const { width } = useWindowDimensions();
    const canvasHeight = width * 0.75;

    const imageUri = useRecolouringStore((s) => s.imageUri);
    const activeArea = useRecolouringStore((s) => s.activeArea);
    const selectedColor = useRecolouringStore((s) => s.selectedColor);
    const setImageUri = useRecolouringStore((s) => s.setImageUri);
    const setActiveArea = useRecolouringStore((s) => s.setActiveArea);
    const setSelectedColor = useRecolouringStore((s) => s.setSelectedColor);

    // Keep the local file:// URI so we can send it to enhanceImage
    const [localFileUri, setLocalFileUri] = useState<string | null>(null);
    const [enhancedImageUrl, setEnhancedImageUrl] = useState<string | null>(
        null,
    );

    const masksMutation = useMutation({
        mutationFn: (base64: string) => generateMasks(base64),
    });

    const colorsMutation = useMutation({
        mutationFn: (base64: string) => suggestColors(base64),
    });

    const enhanceMutation = useMutation({
        mutationFn: () =>
            enhanceImage(localFileUri!, selectedColor, activeArea),
        onSuccess: (data) => setEnhancedImageUrl(data.url),
    });

    const activeMask =
        activeArea === "wall"
            ? (masksMutation.data?.masks.wall ?? null)
            : (masksMutation.data?.masks.floor ?? null);

    const swatches = colorsMutation.data?.colors.length
        ? colorsMutation.data.colors
        : DEFAULT_COLORS;

    async function pickImage() {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.8,
            allowsEditing: false,
            base64: true,
        });

        if (result.canceled) return;

        const asset = result.assets[0];
        setImageUri(asset.uri);
        setLocalFileUri(asset.uri);
        setEnhancedImageUrl(null);

        if (!asset.base64) return;

        masksMutation.mutate(asset.base64);
        colorsMutation.mutate(asset.base64);
    }

    return (
        <ScrollView contentContainerStyle={styles.container}>
            {/* Canvas preview */}
            <View style={[styles.canvasWrapper, { height: canvasHeight }]}>
                {imageUri ? (
                    <>
                        <RecolouringCanvas
                            imageUri={imageUri}
                            maskUrl={activeMask}
                            color={selectedColor}
                            width={width}
                            height={canvasHeight}
                        />
                        {masksMutation.isPending && (
                            <View style={styles.loadingOverlay}>
                                <ActivityIndicator size="large" color="#fff" />
                                <Text style={styles.loadingText}>
                                    Analysing image...
                                </Text>
                            </View>
                        )}
                    </>
                ) : (
                    <TouchableOpacity
                        style={styles.pickImagePlaceholder}
                        onPress={pickImage}
                    >
                        <Text style={styles.pickImageText}>
                            Tap to pick an image
                        </Text>
                    </TouchableOpacity>
                )}
            </View>

            {/* Controls — only shown after image is picked */}
            {imageUri && (
                <View style={styles.controls}>
                    {/* Area toggle */}
                    <View style={styles.toggleRow}>
                        {(["wall", "floor"] as const).map((area) => (
                            <TouchableOpacity
                                key={area}
                                style={[
                                    styles.toggleButton,
                                    activeArea === area &&
                                        styles.toggleButtonActive,
                                ]}
                                onPress={() => setActiveArea(area)}
                            >
                                <Text
                                    style={[
                                        styles.toggleText,
                                        activeArea === area &&
                                            styles.toggleTextActive,
                                    ]}
                                >
                                    {area.charAt(0).toUpperCase() +
                                        area.slice(1)}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>

                    {/* Color swatches */}
                    <View style={styles.swatchRow}>
                        {swatches.map((hex) => (
                            <TouchableOpacity
                                key={hex}
                                style={[
                                    styles.swatch,
                                    { backgroundColor: hex },
                                    selectedColor === hex &&
                                        styles.swatchSelected,
                                ]}
                                onPress={() => setSelectedColor(hex)}
                            />
                        ))}
                    </View>

                    {/* Enhance Image button */}
                    <TouchableOpacity
                        style={[
                            styles.enhanceButton,
                            enhanceMutation.isPending &&
                                styles.enhanceButtonDisabled,
                        ]}
                        onPress={() => enhanceMutation.mutate()}
                        disabled={enhanceMutation.isPending}
                    >
                        {enhanceMutation.isPending ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.enhanceButtonText}>
                                Enhance Image
                            </Text>
                        )}
                    </TouchableOpacity>

                    {/* Enhanced result */}
                    {enhancedImageUrl && (
                        <View>
                            <Text style={styles.sectionLabel}>
                                Enhanced Result
                            </Text>
                            <Image
                                source={{ uri: enhancedImageUrl }}
                                style={[
                                    styles.enhancedImage,
                                    { height: canvasHeight },
                                ]}
                                resizeMode="cover"
                            />
                        </View>
                    )}

                    {/* Error states */}
                    {masksMutation.isError && (
                        <Text style={styles.errorText}>
                            Mask error: {String(masksMutation.error)}
                        </Text>
                    )}
                    {enhanceMutation.isError && (
                        <Text style={styles.errorText}>
                            Enhance error: {String(enhanceMutation.error)}
                        </Text>
                    )}

                    {/* Pick a different image */}
                    <TouchableOpacity
                        style={styles.changeImageButton}
                        onPress={pickImage}
                    >
                        <Text style={styles.changeImageText}>Change Image</Text>
                    </TouchableOpacity>
                </View>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flexGrow: 1,
        backgroundColor: "#fff",
    },
    canvasWrapper: {
        width: "100%",
        backgroundColor: "#f0f0f0",
    },
    pickImagePlaceholder: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    pickImageText: {
        fontSize: 16,
        color: "#888",
    },
    loadingOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: "rgba(0,0,0,0.4)",
        justifyContent: "center",
        alignItems: "center",
    },
    loadingText: {
        color: "#fff",
        marginTop: 8,
        fontSize: 14,
    },
    controls: {
        padding: 16,
        gap: 16,
    },
    toggleRow: {
        flexDirection: "row",
        gap: 8,
    },
    toggleButton: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#ccc",
        alignItems: "center",
    },
    toggleButtonActive: {
        backgroundColor: "#222",
        borderColor: "#222",
    },
    toggleText: {
        fontSize: 14,
        color: "#555",
    },
    toggleTextActive: {
        color: "#fff",
    },
    swatchRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 10,
    },
    swatch: {
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 2,
        borderColor: "transparent",
    },
    swatchSelected: {
        borderColor: "#222",
    },
    enhanceButton: {
        paddingVertical: 14,
        borderRadius: 8,
        backgroundColor: "#222",
        alignItems: "center",
    },
    enhanceButtonDisabled: {
        backgroundColor: "#888",
    },
    enhanceButtonText: {
        color: "#fff",
        fontSize: 15,
        fontWeight: "600",
    },
    sectionLabel: {
        fontSize: 14,
        fontWeight: "600",
        color: "#333",
        marginBottom: 8,
    },
    enhancedImage: {
        width: "100%",
        borderRadius: 12,
    },
    errorText: {
        color: "red",
        fontSize: 13,
    },
    changeImageButton: {
        paddingVertical: 12,
        alignItems: "center",
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#ccc",
    },
    changeImageText: {
        fontSize: 14,
        color: "#555",
    },
});
