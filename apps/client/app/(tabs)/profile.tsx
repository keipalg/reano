import { useRef, useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import GorhomBottomSheet, {
    BottomSheetBackdrop,
    BottomSheetView,
} from "@gorhom/bottom-sheet";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useAuthStore } from "../../store/authStore";
import { useOnboardingStore } from "../../store/onboardingStore";
import { useToastStore } from "../../store/toastStore";
import { Text } from "@/components/ui/text";
import { BottomSheetDragIndicator } from "@/components/ui/bottomsheet";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import AuthInput from "@/components/common/input/AuthInput";
import IconButtonWithText from "@/components/common/button/IconButtonWithText";
import createClient from "@/utils/honoClient";

type FieldRowProps = {
    label: string;
    value: string;
    onSave: (val: string) => Promise<void>;
};

function ProfileFieldRow({ label, value, onSave }: FieldRowProps) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value);
    const [saving, setSaving] = useState(false);

    const startEdit = () => {
        setDraft(value);
        setEditing(true);
    };

    const handleSave = async () => {
        const trimmed = draft.trim();
        if (trimmed === value) {
            setEditing(false);
            return;
        }
        setSaving(true);
        try {
            await onSave(trimmed);
            setEditing(false);
        } finally {
            setSaving(false);
        }
    };

    return (
        <View className="gap-2">
            <Text
                style={{
                    fontFamily: "RethinkSans_400Regular",
                    fontWeight: "500",
                    color: "#262626",
                    fontSize: 14,
                }}
            >
                {label}
            </Text>
            {editing ? (
                <AuthInput
                    value={draft}
                    autoFocus
                    borderWidth={2}
                    onChangeText={setDraft}
                    rightSlot={
                        <Pressable
                            hitSlop={8}
                            disabled={saving}
                            onPress={handleSave}
                        >
                            <ReanoIcon name="check" size={20} />
                        </Pressable>
                    }
                />
            ) : (
                <View
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        height: 55,
                        borderRadius: 8,
                        borderWidth: 2,
                        borderColor: "#DEDEDE",
                        backgroundColor: "#FFF",
                        paddingHorizontal: 16,
                        gap: 12,
                    }}
                >
                    <Text
                        style={{
                            flex: 1,
                            fontSize: 16,
                            color: "#262626",
                            fontFamily: "RethinkSans_400Regular",
                        }}
                    >
                        {value}
                    </Text>
                    <Pressable hitSlop={8} onPress={startEdit}>
                        <ReanoIcon name="edit" size={20} />
                    </Pressable>
                </View>
            )}
        </View>
    );
}

export default function Profile() {
    const logout = useAuthStore((s) => s.logout);
    const user = useAuthStore((s) => s.user);
    const token = useAuthStore((s) => s.token);
    const updateUser = useAuthStore((s) => s.updateUser);
    const resetOnboarding = useOnboardingStore((s) => s.resetOnboarding);
    const showToast = useToastStore((s) => s.show);
    const router = useRouter();

    // Photo
    const sheetRef = useRef<GorhomBottomSheet>(null);
    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [photoUri, setPhotoUri] = useState<string | null>(
        user?.imageUrl ?? null,
    );

    // Password sheet
    const passwordSheetRef = useRef<GorhomBottomSheet>(null);
    const [isPasswordSheetOpen, setIsPasswordSheetOpen] = useState(false);
    const [passwordSheetKey, setPasswordSheetKey] = useState(0);
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showOld, setShowOld] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [passwordError, setPasswordError] = useState<string | null>(null);
    const [savingPassword, setSavingPassword] = useState(false);

    const openSheet = () => setIsSheetOpen(true);
    const closeSheet = () => setIsSheetOpen(false);

    const openPasswordSheet = () => {
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordError(null);
        setShowOld(false);
        setShowNew(false);
        setShowConfirm(false);
        setPasswordSheetKey((k) => k + 1);
        setIsPasswordSheetOpen(true);
    };

    const uploadPhoto = async (uri: string) => {
        const client = createClient(token ?? "");
        const filename = uri.split("/").pop() ?? "photo.jpg";
        const ext = filename.split(".").pop()?.toLowerCase() ?? "jpg";
        const mimeType =
            ext === "png"
                ? "image/png"
                : ext === "webp"
                  ? "image/webp"
                  : "image/jpeg";

        const formData = new FormData();
        formData.append("file", { uri, name: filename, type: mimeType } as any);

        const res = await fetch(
            `${process.env.EXPO_PUBLIC_API_BASE_URL}/api/user/profile/photo`,
            {
                method: "PATCH",
                headers: { Authorization: `Bearer ${token}` },
                body: formData,
            },
        );
        if (!res.ok) throw new Error("Photo upload failed");
        const data = (await res.json()) as {
            imagePath: string;
            imageUrl: string | null;
        };
        await updateUser({ imageUrl: data.imageUrl });
        setPhotoUri(data.imageUrl ?? uri);
        showToast("Profile photo updated");
    };

    const handleTakePhoto = async () => {
        closeSheet();
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== "granted") return;
        const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });
        if (!result.canceled) {
            await uploadPhoto(result.assets[0].uri);
        }
    };

    const handleSelectPhoto = async () => {
        closeSheet();
        await new Promise((resolve) => setTimeout(resolve, 300));
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });
        if (!result.canceled) {
            await uploadPhoto(result.assets[0].uri);
        }
    };

    const handleRemovePhoto = async () => {
        const client = createClient(token ?? "");
        await client.api.user.profile.photo.$delete();
        await updateUser({ imageUrl: null });
        setPhotoUri(null);
        showToast("Profile photo removed");
    };

    const handleUpdateName = async (name: string) => {
        const client = createClient(token ?? "");
        const res = await client.api.user.profile.$patch({ json: { name } });
        if (!res.ok) {
            const data = (await res.json()) as { error?: string };
            throw new Error(data.error ?? "Failed to update name");
        }
        const data = await res.json();
        await updateUser({ name: data.user.name });
        showToast("User Name updated");
    };

    const handleUpdateEmail = async (email: string) => {
        const client = createClient(token ?? "");
        const res = await client.api.user.profile.$patch({ json: { email } });
        if (!res.ok) {
            const data = (await res.json()) as { error?: string };
            throw new Error(data.error ?? "Failed to update email");
        }
        const data = await res.json();
        await updateUser({ email: data.user.email });
        showToast("Email updated");
    };

    const handlePasswordSave = async () => {
        setPasswordError(null);
        if (!oldPassword || !newPassword || !confirmPassword) {
            setPasswordError("All fields are required");
            return;
        }
        if (newPassword.length < 8) {
            setPasswordError("New password must be at least 8 characters");
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError("New passwords do not match");
            return;
        }
        setSavingPassword(true);
        try {
            const client = createClient(token ?? "");
            const res = await client.api.user.password.$patch({
                json: { oldPassword, newPassword },
            });
            if (!res.ok) {
                const data = (await res.json()) as any;
                const message =
                    typeof data.error === "string"
                        ? data.error
                        : (data.error?.message ??
                          data.message ??
                            "Failed to update password");
                setPasswordError(message);
                return;
            }
            showToast("Password updated");
            setIsPasswordSheetOpen(false);
        } finally {
            setSavingPassword(false);
        }
    };

    return (
        <>
            <SafeAreaView className="flex-1 px-3 bg-white">
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1 }}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Logout */}
                    <View className="flex-row justify-end items-center px-6 pt-4">
                        <Pressable onPress={() => logout()} hitSlop={8}>
                            <ReanoIcon name="logout" />
                        </Pressable>
                    </View>

                    {/* Photo row */}
                    <View className="flex-row items-center px-6 py-6 gap-4">
                        <View className="w-16 h-16 rounded-full bg-gray-100 items-center justify-center overflow-hidden">
                            {photoUri ? (
                                <Image
                                    source={{ uri: photoUri }}
                                    style={{ width: 64, height: 64 }}
                                />
                            ) : (
                                <ReanoIcon name="user" size={32} />
                            )}
                        </View>
                        <View className="flex-1 flex-row gap-3 justify-end">
                            <PrimaryButton
                                onPress={openSheet}
                                textClassName="text-sm"
                            >
                                Edit Photo
                            </PrimaryButton>
                            <Pressable
                                onPress={handleRemovePhoto}
                                className="rounded-xl border-reano-neutral-100 border-2 px-6 py-3.5 items-center justify-center"
                            >
                                <Text
                                    className="text-sm text-reano-neutral-100"
                                    style={{
                                        fontFamily: "RethinkSans_600SemiBold",
                                    }}
                                >
                                    Remove
                                </Text>
                            </Pressable>
                        </View>
                    </View>

                    {/* Username */}
                    <View className="px-6 mb-6">
                        <Text
                            className="text-reano-h1 font-bold text-reano-neutral-100"
                            style={{ fontFamily: "RethinkSans_700Bold" }}
                        >
                            {user?.name}
                        </Text>
                    </View>

                    {/* Fields */}
                    <View className="px-6 gap-4 ">
                        <ProfileFieldRow
                            label="User Name"
                            value={user?.name ?? ""}
                            onSave={handleUpdateName}
                        />

                        {/* Password row — static display, pen opens sheet */}
                        <View className="gap-2">
                            <Text
                                style={{
                                    fontFamily: "RethinkSans_400Regular",
                                    color: "#262626",
                                    fontSize: 14,
                                }}
                            >
                                Password
                            </Text>
                            <View
                                style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    height: 55,
                                    borderRadius: 8,
                                    borderWidth: 2,
                                    borderColor: "#DEDEDE",
                                    backgroundColor: "#FFF",
                                    paddingHorizontal: 16,
                                    gap: 12,
                                }}
                            >
                                <Text
                                    style={{
                                        flex: 1,
                                        fontSize: 16,
                                        color: "#262626",
                                        fontFamily: "RethinkSans_400Regular",
                                    }}
                                >
                                    ••••••••
                                </Text>
                                <Pressable
                                    hitSlop={8}
                                    onPress={openPasswordSheet}
                                >
                                    <ReanoIcon name="edit" size={20} />
                                </Pressable>
                            </View>
                        </View>

                        <ProfileFieldRow
                            label="Email"
                            value={user?.email ?? ""}
                            onSave={handleUpdateEmail}
                        />
                    </View>

                    {/* Redo Onboarding */}
                    <View className="px-6 mt-8 mb-4">
                        <Pressable
                            onPress={resetOnboarding}
                            style={{
                                flexDirection: "row",
                                alignItems: "center",
                                justifyContent: "center",
                                height: 35,
                                paddingHorizontal: 8,
                                borderRadius: 8,
                                borderWidth: 1,
                                borderColor: "#000",
                                backgroundColor: "#000",
                                gap: 5,
                                alignSelf: "center",
                            }}
                        >
                            <Text
                                style={{
                                    color: "#fff",
                                    fontSize: 14,
                                    fontWeight: "600",
                                    fontFamily: "RethinkSans_600SemiBold",
                                }}
                            >
                                Redo Onboarding
                            </Text>
                            <ReanoIcon name="restart" size={16} color="#fff" />
                        </Pressable>
                    </View>
                </ScrollView>
            </SafeAreaView>

            {/* Photo picker bottom sheet */}
            <GorhomBottomSheet
                ref={sheetRef}
                index={isSheetOpen ? 0 : -1}
                handleComponent={BottomSheetDragIndicator}
                enableDynamicSizing
                enablePanDownToClose
                backdropComponent={(props) => (
                    <BottomSheetBackdrop
                        {...props}
                        disappearsOnIndex={-1}
                        appearsOnIndex={0}
                        opacity={0.5}
                    />
                )}
                backgroundStyle={{
                    borderTopLeftRadius: 16,
                    borderTopRightRadius: 16,
                }}
                onClose={() => setIsSheetOpen(false)}
            >
                <BottomSheetView className="px-8 pt-6 pb-8 gap-3">
                    <Text
                        style={{
                            textAlign: "center",
                            fontSize: 18,
                            fontFamily: "RethinkSans_700Bold",
                            fontWeight: "700",
                            color: "#262626",
                            marginBottom: 16,
                        }}
                    >
                        Add/Change your Profile Picture
                    </Text>
                    <IconButtonWithText
                        text="Take Photo"
                        icon={<ReanoIcon name="takephoto" size={24} />}
                        onPress={handleTakePhoto}
                        isArrow={false}
                    />
                    <IconButtonWithText
                        text="Select from Library"
                        icon={<ReanoIcon name="imagelibrary" size={24} />}
                        onPress={handleSelectPhoto}
                        isArrow={false}
                    />
                </BottomSheetView>
            </GorhomBottomSheet>

            {/* Password bottom sheet */}
            <GorhomBottomSheet
                ref={passwordSheetRef}
                index={isPasswordSheetOpen ? 0 : -1}
                handleComponent={BottomSheetDragIndicator}
                enableDynamicSizing
                enablePanDownToClose
                backdropComponent={(props) => (
                    <BottomSheetBackdrop
                        {...props}
                        disappearsOnIndex={-1}
                        appearsOnIndex={0}
                        opacity={0.5}
                    />
                )}
                backgroundStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
                onClose={() => setIsPasswordSheetOpen(false)}
            >
                <BottomSheetView className="px-8 pt-6 pb-8 gap-3">
                    <Text
                        style={{
                            textAlign: "center",
                            fontSize: 18,
                            fontFamily: "RethinkSans_700Bold",
                            fontWeight: "700",
                            color: "#262626",
                            marginBottom: 16,
                        }}
                    >
                        Change Password
                    </Text>
                    <AuthInput
                        key={`old-${passwordSheetKey}`}
                        placeholder="Current Password"
                        secureTextEntry={!showOld}
                        value={oldPassword}
                        onChangeText={setOldPassword}
                        autoCapitalize="none"
                        rightSlot={
                            <Pressable
                                hitSlop={8}
                                onPress={() => setShowOld((v) => !v)}
                            >
                                <ReanoIcon
                                    name={showOld ? "eye-open" : "eye-close"}
                                    size={20}
                                />
                            </Pressable>
                        }
                    />
                    <AuthInput
                        key={`new-${passwordSheetKey}`}
                        placeholder="New Password"
                        secureTextEntry={!showNew}
                        value={newPassword}
                        onChangeText={setNewPassword}
                        autoCapitalize="none"
                        rightSlot={
                            <Pressable
                                hitSlop={8}
                                onPress={() => setShowNew((v) => !v)}
                            >
                                <ReanoIcon
                                    name={showNew ? "eye-open" : "eye-close"}
                                    size={20}
                                />
                            </Pressable>
                        }
                    />
                    <AuthInput
                        key={`confirm-${passwordSheetKey}`}
                        placeholder="Confirm Password"
                        secureTextEntry={!showConfirm}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        autoCapitalize="none"
                        rightSlot={
                            <Pressable
                                hitSlop={8}
                                onPress={() => setShowConfirm((v) => !v)}
                            >
                                <ReanoIcon
                                    name={
                                        showConfirm ? "eye-open" : "eye-close"
                                    }
                                    size={20}
                                />
                            </Pressable>
                        }
                    />
                    {passwordError && (
                        <Text className="text-error-600 text-sm">
                            {passwordError}
                        </Text>
                    )}
                    <PrimaryButton
                        onPress={handlePasswordSave}
                        disabled={savingPassword}
                        className="w-full mt-2"
                    >
                        {savingPassword ? "Saving..." : "Save"}
                    </PrimaryButton>
                </BottomSheetView>
            </GorhomBottomSheet>
        </>
    );
}