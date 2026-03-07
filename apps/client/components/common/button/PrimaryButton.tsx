import { Button, ButtonText } from "@/components/ui/button";

export default function PrimaryButton({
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
            variant="solid"
            action="primary"
            className={`bg-black rounded-xl px-6 py-3.5 ${className ?? ""}`}
        >
            <ButtonText
                className="text-white text-sm font-semibold leading-5 tracking-[0.1px]"
                style={{ fontFamily: "RethinkSans_600SemiBold" }}
            >
                {children}
            </ButtonText>
        </Button>
    );
}
