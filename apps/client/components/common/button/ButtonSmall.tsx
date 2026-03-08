import { Button, ButtonText } from "@/components/ui/button";

export default function ButtonSmall({
    onPress,
    children,
    className,
}: {
    onPress?: () => void;
    children: string;
    className?: string;
}) {
    return (
        <Button
            onPress={onPress}
            variant="solid"
            action="primary"
            className={`bg-reano-neutral-100 rounded-lg px-6 py-3 h-auto ${className ?? ""}`}
        >
            <ButtonText
                className="text-white text-sm font-semibold"
                style={{ fontFamily: "RethinkSans_600SemiBold" }}
            >
                {children}
            </ButtonText>
        </Button>
    );
}
