import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalHeader,
    ModalCloseButton,
    ModalBody,
    ModalFooter,
} from '@/components/ui/modal';
import { Heading } from '@/components/ui/heading';
import { Icon, CloseIcon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { Button, ButtonText } from '@/components/ui/button';
import { View } from 'react-native';

export type ConfirmationModalProps = {
    showModal: boolean;
    setShowModal: (show: boolean) => void;
    title: string;
    text: string;
    confirmIcon?: React.ReactNode;
    confirmLabel?: string;
    onConfirm: () => void;
    cancelLabel?: string;
    onCancel?: () => void;
    children?: React.ReactNode;
};

const ConfirmationModal = ({
    showModal,
    setShowModal,
    title,
    text,
    confirmIcon,
    confirmLabel = "Save",
    onConfirm,
    cancelLabel = "Cancel",
    onCancel,
    children,
}: ConfirmationModalProps) => {
    return (
        <Modal
            isOpen={showModal}
            onClose={() => {
                setShowModal(false);
            }}
            size="md"
        >
            <ModalBackdrop />
            <ModalContent>
                <ModalHeader>
                    <Heading size="lg">{title}</Heading>
                    <ModalCloseButton>
                        <Icon as={CloseIcon} />
                    </ModalCloseButton>
                </ModalHeader>
                <ModalBody>
                    <Text>{text}</Text>
                    {children}
                </ModalBody>
                <ModalFooter className="flex-row gap-2">
                    <View className="flex-1">
                        <Button
                            variant="outline"
                            action="secondary"
                            className="w-full rounded-xl border-gray-400"
                            onPress={() => {
                                onCancel?.();
                                setShowModal(false);
                            }}
                        >
                            <ButtonText className="text-black text-center">
                                {cancelLabel}
                            </ButtonText>
                        </Button>
                    </View>

                    <View className="flex-1">
                        <Button
                            className="w-full bg-gray-300 rounded-xl"
                            onPress={() => {
                                onConfirm();
                                setShowModal(false);
                            }}
                        >
                            <View className="flex-row items-center justify-center">
                                {confirmIcon}
                                <ButtonText className="text-black ml-2">
                                    {confirmLabel}
                                </ButtonText>
                            </View>
                        </Button>
                    </View>
                </ModalFooter>
            </ModalContent>
        </Modal>
    )
};

export default ConfirmationModal;
