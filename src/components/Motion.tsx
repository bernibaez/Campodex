import React, { useEffect } from "react";
import type { ReactNode } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

/**
 * Cambio de pantalla suave: la nueva entra deslizándose unos pocos píxeles
 * desde el lado hacia el que se navega, con un fundido.
 */
export function ScreenTransition({
  screenKey,
  children,
  style,
  direction = "forward",
}: {
  screenKey: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  direction?: "forward" | "back";
}) {
  const reduced = useReducedMotion();
  const entering = reduced
    ? undefined
    : (direction === "back" ? SlideInLeftSoft : SlideInRightSoft);
  return (
    <Animated.View key={screenKey} entering={entering} style={[{ flex: 1 }, style]}>
      {children}
    </Animated.View>
  );
}

const SOFT_SLIDE = 28;
const SlideInRightSoft = () => {
  "worklet";
  return {
    initialValues: { opacity: 0, transform: [{ translateX: SOFT_SLIDE }] },
    animations: {
      opacity: withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) }),
      transform: [{ translateX: withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) }) }],
    },
  };
};
const SlideInLeftSoft = () => {
  "worklet";
  return {
    initialValues: { opacity: 0, transform: [{ translateX: -SOFT_SLIDE }] },
    animations: {
      opacity: withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) }),
      transform: [{ translateX: withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) }) }],
    },
  };
};

export function FadeInView({
  children,
  delay = 0,
  style,
}: {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      entering={
        reduced
          ? undefined
          : FadeInDown.delay(delay).duration(240).easing(Easing.out(Easing.cubic))
      }
      style={style}
    >
      {children}
    </Animated.View>
  );
}

export function ScalePressable({
  children,
  onPress,
  disabled,
  accessibilityLabel,
  style,
  scaleTo = 0.97,
}: {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
}) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        accessibilityLabel={accessibilityLabel}
        onPressIn={() => {
          if (!reduced) {
            scale.value = withTiming(scaleTo, { duration: 100, easing: Easing.out(Easing.quad) });
          }
        }}
        onPressOut={() => {
          if (!reduced) {
            scale.value = withTiming(1, { duration: 130, easing: Easing.out(Easing.quad) });
          }
        }}
        style={style}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

export function SkeletonBox({
  width = "100%",
  height = 16,
  borderRadius = 10,
  color = "#E4E8E1",
  style,
}: {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    if (reduced) return;
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.95, { duration: 750, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.42, { duration: 750, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [opacity, reduced]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        { width, height, borderRadius, backgroundColor: color },
        animStyle,
        style,
      ]}
    />
  );
}

export function PulseDot({ color = "#DC4444", size = 7 }: { color?: string; size?: number }) {
  const reduced = useReducedMotion();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (reduced) return;
    scale.value = withRepeat(
      withSequence(
        withTiming(1.35, { duration: 650, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 650, easing: Easing.in(Easing.ease) }),
      ),
      -1,
      false,
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.45, { duration: 650 }),
        withTiming(1, { duration: 650 }),
      ),
      -1,
      false,
    );
  }, [scale, opacity, reduced]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        },
        animStyle,
      ]}
    />
  );
}

export function ScannerLaser() {
  const reduced = useReducedMotion();
  const translateY = useSharedValue(-84);

  useEffect(() => {
    if (reduced) return;
    translateY.value = withRepeat(
      withSequence(
        withTiming(84, { duration: 1250, easing: Easing.inOut(Easing.sin) }),
        withTiming(-84, { duration: 1250, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
  }, [translateY, reduced]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: 18,
          right: 18,
          height: 2,
          borderRadius: 2,
          backgroundColor: "#EFC43B",
          shadowColor: "#EFC43B",
          shadowOpacity: 0.7,
          shadowRadius: 6,
          elevation: 4,
        },
        animStyle,
      ]}
    />
  );
}

export { Animated, FadeIn, FadeOut };
