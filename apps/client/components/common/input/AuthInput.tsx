import { useRef, useEffect, useCallback, memo, ReactNode } from "react";
import {
    Animated,
    TextInput,
    TextInputProps,
    NativeSyntheticEvent,
    TextInputFocusEventData,
    Platform,
} from "react-native";

// Border state values
const BORDER = { DEFAULT: 0, FOCUSED: 1, FILLED: 2, ERROR: 3 } as const;

const TEXT_INPUT_STYLE = {
    flex: 1,
    fontSize: 16,
    color: "#262626",
    fontFamily: "RethinkSans_400Regular",
    paddingVertical: 0,
} as const;

// Memoized TextInput — insulated from any parent re-renders
const TextInputCore = memo(function TextInputCore(props: TextInputProps) {
    return (
        <TextInput
            style={TEXT_INPUT_STYLE}
            placeholderTextColor="#BCBCBC"
            {...props}
        />
    );
});

type Props = TextInputProps & {
    leftIcon?: ReactNode;
    rightSlot?: ReactNode;
    isInvalid?: boolean;
    borderWidth?: number;
};

export default function AuthInput({
    leftIcon,
    rightSlot,
    isInvalid = false,
    borderWidth = 2,
    onFocus: externalOnFocus,
    onBlur: externalOnBlur,
    onChangeText: externalOnChangeText,
    value,
    ...props
}: Props) {
    // Animated.Value — all visual updates go directly to native, zero React re-renders
    const initialHasText = (value?.length ?? 0) > 0;
    const borderAnim = useRef(new Animated.Value(initialHasText ? BORDER.FILLED : BORDER.DEFAULT)).current;
    const shadowAnim = useRef(new Animated.Value(0)).current;

    // Refs to track state without triggering re-renders
    const isFocusedRef = useRef(false);
    const hasTextRef = useRef(initialHasText);
    const isInvalidRef = useRef(isInvalid);

    // Keep isInvalidRef in sync without recreating callbacks
    useEffect(() => {
        isInvalidRef.current = isInvalid;
        if (isInvalid) {
            borderAnim.setValue(BORDER.ERROR);
            shadowAnim.setValue(0);
        } else {
            resolveBorder();
        }
    }, [isInvalid]); // eslint-disable-line react-hooks/exhaustive-deps

    const resolveBorder = useCallback(() => {
        if (isInvalidRef.current) return;
        if (isFocusedRef.current) {
            borderAnim.setValue(BORDER.FOCUSED);
            shadowAnim.setValue(1);
        } else if (hasTextRef.current) {
            borderAnim.setValue(BORDER.FILLED);
            shadowAnim.setValue(0);
        } else {
            borderAnim.setValue(BORDER.DEFAULT);
            shadowAnim.setValue(0);
        }
    }, [borderAnim, shadowAnim]);

    const handleFocus = useCallback(
        (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
            isFocusedRef.current = true;
            resolveBorder();
            externalOnFocus?.(e);
        },
        [resolveBorder, externalOnFocus]
    );

    const handleBlur = useCallback(
        (e: NativeSyntheticEvent<TextInputFocusEventData>) => {
            isFocusedRef.current = false;
            resolveBorder();
            externalOnBlur?.(e);
        },
        [resolveBorder, externalOnBlur]
    );

    const handleChangeText = useCallback(
        (text: string) => {
            hasTextRef.current = text.length > 0;
            externalOnChangeText?.(text);
        },
        [externalOnChangeText]
    );

    const animatedBorderColor = borderAnim.interpolate({
        inputRange: [0, 1, 2, 3],
        outputRange: ["#DEDEDE", "#cc5d28", "#262626", "#c90016"],
    });

    // Shadow via opacity animation — iOS only (elevation changes cause layout
    // recalculation on Android which can dismiss the keyboard)
    const shadowStyle =
        Platform.OS === "ios"
            ? {
                  shadowColor: "#BCBCBC",
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: shadowAnim,
                  shadowRadius: 7.5,
              }
            : {};

    return (
        <Animated.View
            style={[
                {
                    flexDirection: "row",
                    alignItems: "center",
                    height: 55,
                    borderRadius: 8,
                    borderWidth,
                    borderColor: animatedBorderColor,
                    backgroundColor: "#FFF",
                    paddingHorizontal: 16,
                    gap: 12,
                },
                shadowStyle,
            ]}
        >
            {leftIcon}
            <TextInputCore
                onFocus={handleFocus}
                onBlur={handleBlur}
                onChangeText={handleChangeText}
                value={value}
                {...props}
            />
            {rightSlot}
        </Animated.View>
    );
}
