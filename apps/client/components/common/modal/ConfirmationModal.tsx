import {
    Modal,
    ModalBackdrop,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
} from "@/components/ui/modal";
import DeleteButton from "@/components/common/button/DeleteButton";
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
    confirmDisabled?: boolean;
    cancelLabel?: string;
    onCancel?: () => void;
    children?: React.ReactNode;
    variant?: "default" | "delete";
};

const ConfirmationModal = ({
    showModal,
    setShowModal,
    title,
    text,
    confirmLabel = "Save",
    onConfirm,
    confirmDisabled = false,
    cancelLabel = "Cancel",
    onCancel,
    children,
    variant = "default",
}: ConfirmationModalProps) => {
    return (
        <Modal
            isOpen={showModal}
            onClose={() => {
                setShowModal(false);
            }}
            size="lg"
        >
            <ModalBackdrop />
            <ModalContent className="rounded-xl p-7">
                <ModalHeader>
                    <Heading className="font-heading text-reano-h2 text-center w-full leading-6 tracking-[0.1px]">
                        {title}
                    </Heading>
                </ModalHeader>
                {(text || children) && (
                    <ModalBody className="pt-2">
                        {text && (
                            <Text className="text-reano-body-secondary-regular text-center leading-5 tracking-[0.1px]">
                                {text}
                            </Text>
                        )}
                        {children}
                    </ModalBody>
                )}
                <ModalFooter className="flex-row gap-2 pt-5">
                    <SecondaryButton
                        className="flex-1 h-14"
                        onPress={() => {
                            onCancel?.();
                            setShowModal(false);
                        }}
                    >
                        {cancelLabel}
                    </SecondaryButton>
                    {variant === "delete" ? (
                        <DeleteButton
                            className="flex-1 h-14"
                            onPress={() => {
                                onConfirm();
                                setShowModal(false);
                            }}
                        >
                            {confirmLabel}
                        </DeleteButton>
                    ) : (
                        <PrimaryButton
                            className="flex-1 h-14"
                            onPress={() => {
                                onConfirm();
                                setShowModal(false);
                            }}
                            disabled={confirmDisabled}
                        >
                            {confirmLabel}
                        </PrimaryButton>
                    )}
                </ModalFooter>
            </ModalContent>
        </Modal>
    );
};

export default ConfirmationModal;
