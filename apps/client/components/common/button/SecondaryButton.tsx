import { Button, ButtonText } from "@/components/ui/button";

export default function SecondaryButton({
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
            size="lg"
            variant="outline"
            action="default"
            className={`bg-white border-gray-300 rounded-xl ${className ?? ""}`}
        >
            <ButtonText
                className="text-neutral-800 text-sm font-semibold leading-5 tracking-[0.1px] break-words"
                style={{ fontFamily: "RethinkSans_600SemiBold" }}
            >
                {children}
            </ButtonText>
        </Button>
    );
}
