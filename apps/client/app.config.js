const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

module.exports = ({ config }) => {
    const devName = process.env.DEV_NAME;
    if (!devName) {
        throw new Error(
            "DEV_NAME is not defined in apps/client/.env — bundleIdentifier requires com.reano.app.{dev-name}",
        );
    }
    const bundleId = `com.reano.app.${devName}`;

    return {
        ...config,
        expo: {
            name: "Reano",
            slug: "reano",
            version: "1.0.0",
            orientation: "portrait",
            icon: "./assets/images/reano-app-icon.png",
            scheme: "client",
            userInterfaceStyle: "automatic",
            newArchEnabled: true,
            ios: {
                supportsTablet: true,
                infoPlist: {
                    NSPhotoLibraryUsageDescription:
                        "Allow $(PRODUCT_NAME) to access your photos",
                    NSPhotoLibraryAddUsageDescription:
                        "Allow $(PRODUCT_NAME) to save photos",
                    NSCameraUsageDescription:
                        "Allow $(PRODUCT_NAME) to use your camera",
                    NSMicrophoneUsageDescription:
                        "Allow $(PRODUCT_NAME) to use your microphone",
                },
                bundleIdentifier: bundleId,
            },
            android: {
                adaptiveIcon: {
                    backgroundColor: "#E6F4FE",
                    foregroundImage:
                        "./assets/images/reano-app-icon-centered.png",
                    backgroundImage:
                        "./assets/images/reano-app-icon-centered.png",
                    monochromeImage:
                        "./assets/images/reano-app-icon-centered.png",
                },
                edgeToEdgeEnabled: true,
                predictiveBackGestureEnabled: false,
                package: bundleId,
            },
            web: {
                output: "static",
                favicon: "./assets/images/favicon.png",
            },
            plugins: [
                "expo-router",
                [
                    "expo-splash-screen",
                    {
                        image: "./assets/images/reano-app-icon.png",
                        imageWidth: 200,
                        resizeMode: "contain",
                        backgroundColor: "#ffffff",
                        dark: {
                            backgroundColor: "#000000",
                        },
                    },
                ],
                "expo-secure-store",
                "expo-video",
                "@reactvision/react-viro",
                [
                    "./plugins/withDepthModel",
                    {
                        "modelPath": "./assets/DepthPro.mlmodelc"
                    }
                ]

            ],
            experiments: {
                typedRoutes: true,
                reactCompiler: true,
            },
        },
    };
};