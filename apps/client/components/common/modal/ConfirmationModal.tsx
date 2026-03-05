import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from "@/components/ui/modal";
import PrimaryButton from "@/components/common/button/PrimaryButton";
import SecondaryButton from "@/components/common/button/SecondaryButton";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";

export type ConfirmationModalProps = {
    showModal: boolean;
    setShowModal: (show: boolean) => void;
    title: string;
    text?: string;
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
            <ModalContent className="rounded-xl p-8">
                <ModalHeader>
                    <Heading className="font-body text-reano-h2 text-center w-full">
                        {title}
                    </Heading>
                </ModalHeader>
                <ModalBody>
                    {text && (
                        <Text className="font-body text-reano-body-secondary-regular text-center">
                            {text}
                        </Text>
                    )}
                    {children}
                </ModalBody>
                <ModalFooter className="flex-row gap-2">
                    <SecondaryButton
                        className="flex-1 h-14"
                        onPress={() => {
                            onCancel?.();
                            setShowModal(false);
                        }}
                    >
                        {cancelLabel}
                    </SecondaryButton>
                    <PrimaryButton
                        className="flex-1 h-14"
                        onPress={() => {
                            onConfirm();
                            setShowModal(false);
                        }}
                    >
                        {confirmLabel}
                    </PrimaryButton>
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};

export default ConfirmationModal;
