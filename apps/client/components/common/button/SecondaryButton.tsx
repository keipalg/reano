import { Button, ButtonText } from "@/components/ui/button";

export default function SecondaryButton({
    onPress,
    children,
    className,
    selected,
    disabled,
}: {
    onPress?: () => void;
    children: string;
    className?: string;
    selected?: boolean;
    disabled?: boolean;
}) {
    return (
        <Button
            onPress={onPress}
            isDisabled={disabled}
            size="lg"
            variant="outline"
            action="default"
            className={`rounded-xl ${
                selected
                    ? "bg-reano-main-100 border-transparent shadow-reano-default"
                    : disabled
                      ? "bg-reano-neutral-0 border-2 border-reano-neutral-40 shadow-reano-default"
                      : "bg-reano-neutral-0 border-reano-neutral-50"
            } ${className ?? ""}`}
        >
            <ButtonText
                className={`text-sm font-semibold leading-5 tracking-[0.1px] break-words ${selected ? "text-reano-neutral-0" : "text-neutral-800"}`}
                style={{ fontFamily: "RethinkSans_600SemiBold" }}
            >
                {children}
            </ButtonText>
        </Button>
    );
}
