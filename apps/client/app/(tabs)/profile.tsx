import { useRef, useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import GorhomBottomSheet from "@gorhom/bottom-sheet";
import * as ImagePicker from "expo-image-picker";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAuthStore } from "../../store/authStore";
import { useOnboardingStore } from "../../store/onboardingStore";
import { Text } from "@/components/ui/text";
import { Heading } from "@/components/ui/heading";
import { Input, InputField, InputSlot } from "@/components/ui/input";
import { VStack } from "@/components/ui/vstack";
import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalHeader,
    ModalCloseButton,
    ModalBody,
    ModalFooter,
} from "@/components/ui/modal";
import { Button, ButtonText } from "@/components/ui/button";
import { Icon, CloseIcon } from "@/components/ui/icon";
import { BottomSheetDragIndicator } from "@/components/ui/bottomsheet";
import { ReanoIcon } from "@/components/common/icons/ReanoIcon";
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
        <View className="py-4 border-b border-gray-200">
            <View className="flex-row justify-between items-center">
                <View className="flex-1 mr-4">
                    <Text bold>{label}</Text>
                    {editing ? (
                        <Input variant="underlined" size="md" className="mt-1">
                            <InputField
                                value={draft}
                                onChangeText={setDraft}
                                autoFocus
                            />
                        </Input>
                    ) : (
                        <Text className="text-typography-500 mt-1">
                            {value || "—"}
                        </Text>
                    )}
                </View>
                <Pressable
                    hitSlop={8}
                    disabled={saving}
                    onPress={editing ? handleSave : startEdit}
                >
                    {editing ? (
                        <ReanoIcon name="check" />
                    ) : (
                        <ReanoIcon name="edit" />
                    )}
                </Pressable>
            </View>
        </View>
    );
}

export default function Profile() {
    const logout = useAuthStore((s) => s.logout);
    const user = useAuthStore((s) => s.user);
    const token = useAuthStore((s) => s.token);
    const updateUser = useAuthStore((s) => s.updateUser);
    const resetOnboarding = useOnboardingStore((s) => s.resetOnboarding);

    // Photo
    const sheetRef = useRef<GorhomBottomSheet>(null);
    const [isSheetOpen, setIsSheetOpen] = useState(false);
    const [photoUri, setPhotoUri] = useState<string | null>(null);

    // Password modal
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showOld, setShowOld] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [passwordError, setPasswordError] = useState<string | null>(null);
    const [savingPassword, setSavingPassword] = useState(false);

    const openSheet = () => {
        setIsSheetOpen(true);
    };

    const closeSheet = () => {
        setIsSheetOpen(false);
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
            setPhotoUri(result.assets[0].uri);
        }
    };

    const handleSelectPhoto = async () => {
        closeSheet();
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsEditing: true,
            aspect: [1, 1],
            quality: 0.8,
        });
        if (!result.canceled) {
            setPhotoUri(result.assets[0].uri);
        }
    };

    const handleRemovePhoto = () => {
        setPhotoUri(null);
        closeSheet();
    };

    const openPasswordModal = () => {
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordError(null);
        setShowOld(false);
        setShowNew(false);
        setShowConfirm(false);
        setShowPasswordModal(true);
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
            setShowPasswordModal(false);
        } finally {
            setSavingPassword(false);
        }
    };

    return (
        <>
            <SafeAreaView className="flex-1 bg-white">
                <ScrollView
                    contentContainerStyle={{ flexGrow: 1 }}
                    keyboardShouldPersistTaps="handled"
                >
                    {/* Header */}
                    <View className="flex-row justify-between items-center px-4 pt-2">
                        <Heading size="2xl">Profile</Heading>
                        <Pressable onPress={() => logout()} hitSlop={8}>
                            <ReanoIcon name="logout" />
                        </Pressable>
                    </View>

                    {/* Avatar — left aligned with edit icon beside */}
                    <View className="flex-row items-center px-4 py-6 gap-4">
                        <View className="w-20 h-20 rounded-full bg-gray-100 items-center justify-center overflow-hidden">
                            {photoUri ? (
                                <Image
                                    source={{ uri: photoUri }}
                                    style={{ width: 80, height: 80 }}
                                />
                            ) : (
                                <ReanoIcon name="user" size={40} />
                            )}
                        </View>
                        <Pressable hitSlop={8} onPress={openSheet}>
                            <ReanoIcon name="edit" size={20} />
                        </Pressable>
                    </View>

                    {/* Fields */}
                    <View className="px-4">
                        <ProfileFieldRow
                            label="User Name"
                            value={user?.name ?? ""}
                            onSave={handleUpdateName}
                        />

                        {/* Password row — edit opens modal */}
                        <View className="py-4 border-b border-gray-200">
                            <View className="flex-row justify-between items-center">
                                <View className="flex-1 mr-4">
                                    <Text bold>Password</Text>
                                    <Text className="text-typography-500 mt-1">
                                        ••••••••
                                    </Text>
                                </View>
                                <Pressable
                                    hitSlop={8}
                                    onPress={openPasswordModal}
                                >
                                    <ReanoIcon name="edit" />
                                </Pressable>
                            </View>
                        </View>

                        <ProfileFieldRow
                            label="Email"
                            value={user?.email ?? ""}
                            onSave={handleUpdateEmail}
                        />
                    </View>

                    {__DEV__ && (
                        <View className="px-4 mt-8">
                            <Button
                                variant="outline"
                                size="md"
                                action="secondary"
                                onPress={resetOnboarding}
                            >
                                <ButtonText>Reset Onboarding</ButtonText>
                            </Button>
                        </View>
                    )}
                </ScrollView>
            </SafeAreaView>

            {/* Photo picker bottom sheet */}
            {isSheetOpen && (
                <Pressable
                    style={{
                        position: "absolute",
                        top: 0,
                        bottom: 0,
                        left: 0,
                        right: 0,
                        backgroundColor: "rgba(0,0,0,0.4)",
                    }}
                    onPress={closeSheet}
                />
            )}
            <GorhomBottomSheet
                ref={sheetRef}
                snapPoints={["30%"]}
                index={isSheetOpen ? 0 : -1}
                handleComponent={BottomSheetDragIndicator}
                enableDynamicSizing={false}
                enablePanDownToClose
                backgroundStyle={{
                    borderTopLeftRadius: 24,
                    borderTopRightRadius: 24,
                }}
                onClose={() => setIsSheetOpen(false)}
            >
                <View className="px-4 pt-2 pb-8 gap-1">
                    <Pressable
                        className="flex-row items-center gap-3 py-4 border-b border-gray-100"
                        onPress={handleTakePhoto}
                    >
                        <Ionicons
                            name="camera-outline"
                            size={22}
                            color="#262626"
                        />
                        <Text>Take Photo</Text>
                    </Pressable>
                    <Pressable
                        className="flex-row items-center gap-3 py-4 border-b border-gray-100"
                        onPress={handleSelectPhoto}
                    >
                        <Ionicons
                            name="image-outline"
                            size={22}
                            color="#262626"
                        />
                        <Text>Select from Library</Text>
                    </Pressable>
                    <Pressable
                        className="flex-row items-center gap-3 py-4"
                        onPress={handleRemovePhoto}
                    >
                        <Ionicons
                            name="trash-outline"
                            size={22}
                            color="#ef4444"
                        />
                        <Text className="text-red-500">Remove Photo</Text>
                    </Pressable>
                </View>
            </GorhomBottomSheet>

            {/* Password change modal */}
            <Modal
                isOpen={showPasswordModal}
                onClose={() => setShowPasswordModal(false)}
                size="md"
            >
                <ModalBackdrop />
                <ModalContent>
                    <ModalHeader>
                        <Heading size="lg">Change Password</Heading>
                        <ModalCloseButton>
                            <Icon as={CloseIcon} />
                        </ModalCloseButton>
                    </ModalHeader>
                    <ModalBody>
                        <VStack className="gap-3">
                            <Input
                                variant="outline"
                                size="lg"
                                className="rounded-xl"
                            >
                                <InputField
                                    placeholder="Current Password"
                                    secureTextEntry={!showOld}
                                    value={oldPassword}
                                    onChangeText={setOldPassword}
                                    autoCapitalize="none"
                                />
                                <InputSlot
                                    className="pr-3"
                                    onPress={() => setShowOld((v) => !v)}
                                >
                                    {showOld ? (
                                        <ReanoIcon name="eye-open" />
                                    ) : (
                                        <ReanoIcon name="eye-close" />
                                    )}
                                </InputSlot>
                            </Input>
                            <Input
                                variant="outline"
                                size="lg"
                                className="rounded-xl"
                            >
                                <InputField
                                    placeholder="New Password"
                                    secureTextEntry={!showNew}
                                    value={newPassword}
                                    onChangeText={setNewPassword}
                                    autoCapitalize="none"
                                />
                                <InputSlot
                                    className="pr-3"
                                    onPress={() => setShowNew((v) => !v)}
                                >
                                    {showNew ? (
                                        <ReanoIcon name="eye-open" />
                                    ) : (
                                        <ReanoIcon name="eye-close" />
                                    )}
                                </InputSlot>
                            </Input>
                            <Input
                                variant="outline"
                                size="lg"
                                className="rounded-xl"
                            >
                                <InputField
                                    placeholder="Confirm New Password"
                                    secureTextEntry={!showConfirm}
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    autoCapitalize="none"
                                />
                                <InputSlot
                                    className="pr-3"
                                    onPress={() => setShowConfirm((v) => !v)}
                                >
                                    {showConfirm ? (
                                        <ReanoIcon name="eye-open" />
                                    ) : (
                                        <ReanoIcon name="eye-close" />
                                    )}
                                </InputSlot>
                            </Input>
                            {passwordError && (
                                <Text className="text-error-600 text-sm">
                                    {passwordError}
                                </Text>
                            )}
                        </VStack>
                    </ModalBody>
                    <ModalFooter className="flex-row gap-2">
                        <View className="flex-1">
                            <Button
                                variant="outline"
                                action="secondary"
                                className="w-full rounded-xl border-gray-400"
                                onPress={() => setShowPasswordModal(false)}
                            >
                                <ButtonText className="text-black">
                                    Cancel
                                </ButtonText>
                            </Button>
                        </View>
                        <View className="flex-1">
                            <Button
                                className="w-full bg-gray-300 rounded-xl"
                                disabled={savingPassword}
                                onPress={handlePasswordSave}
                            >
                                <ButtonText className="text-black">
                                    {savingPassword ? "Saving..." : "Save"}
                                </ButtonText>
                            </Button>
                        </View>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </>
    );
}
