import React, { useEffect, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  runOnJS,
  runOnUI,
  scrollTo,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { ChevronsUp, Compass, type LucideIcon } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScalePressable } from "./Motion";
import { GradientOverlay, type GradientStop } from "./GradientOverlay";

const SLIDE_GRADIENT: GradientStop[] = [
  { offset: "0%", color: "#07151A", opacity: 0.48 },
  { offset: "28%", color: "#07151A", opacity: 0.16 },
  { offset: "62%", color: "#07151A", opacity: 0.08 },
  { offset: "86%", color: "#07151A", opacity: 0.45 },
  { offset: "100%", color: "#07151A", opacity: 0.72 },
];

export interface OnboardingSlide {
  icon: LucideIcon;
  photo: ImageSourcePropType;
  eyebrow: string;
  title: string;
  description: string;
}

const AUTO_ADVANCE_MS = 6500;

/**
 * Pantalla de presentación minimalista a pantalla completa:
 * fotografía cinematográfica, titular editorial apilado en la parte superior izquierda
 * y cápsula vertical translúcida con flechas animadas y botón circular blanco «Ir».
 */
export function OnboardingCarousel({
  slides,
  onFinish,
  onDemo,
}: {
  slides: OnboardingSlide[];
  onFinish: () => void;
  onDemo: () => void;
}) {
  const { width, height } = useWindowDimensions();
  const compact = height < 700;
  const reduced = useReducedMotion();
  const scrollX = useSharedValue(0);
  const lastIndex = useSharedValue(0);
  const chevronY = useSharedValue(0);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const touched = useRef(false);

  useEffect(() => {
    if (reduced) return;
    chevronY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 750, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 750, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
  }, [chevronY, reduced]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: chevronY.value }],
  }));

  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollX.value = e.contentOffset.x;
      const w = Math.max(1, e.layoutMeasurement.width);
      const i = Math.round(e.contentOffset.x / w);
      if (i !== lastIndex.value) {
        lastIndex.value = i;
        runOnJS(setIndex)(i);
      }
    },
  });

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  const goTo = (i: number) => {
    const x = i * width;
    const animated = !reduced;
    runOnUI(() => {
      "worklet";
      scrollTo(scrollRef, x, 0, animated);
    })();
  };

  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => {
      if (touched.current) return;
      if (indexRef.current < slides.length - 1) goTo(indexRef.current + 1);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, slides.length, width]);

  return (
    <View style={styles.root}>
      {/* Carrusel de escenas a pantalla completa */}
      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          touched.current = true;
        }}
        style={styles.flex}
      >
        {slides.map((slide, i) => (
          <Slide
            key={slide.title}
            slide={slide}
            i={i}
            width={width}
            compact={compact}
            scrollX={scrollX}
          />
        ))}
      </Animated.ScrollView>

      {/* Cabecera minimalista superior */}
      <SafeAreaView edges={["top"]} style={styles.topBar} pointerEvents="box-none">
        <View style={styles.brandRow}>
          <Compass size={16} color="#EFC43B" strokeWidth={2.2} />
          <Text style={styles.brandText}>
            Campo<Text style={{ color: "#EFC43B" }}>Dex</Text>
          </Text>
        </View>

        <Pressable
          onPress={onFinish}
          style={({ pressed }) => [styles.skipBtn, { opacity: pressed ? 0.65 : 1 }]}
          accessibilityRole="button"
        >
          <Text style={styles.skipText}>Omitir</Text>
        </Pressable>
      </SafeAreaView>

      {/* Cápsula vertical translúcida con flechas animadas + botón circular blanco «Ir» */}
      <SafeAreaView edges={["bottom"]} style={styles.footer} pointerEvents="box-none">
        <ScalePressable
          onPress={() => {
            touched.current = true;
            onFinish();
          }}
          accessibilityLabel="Entrar a CampoDex"
          style={styles.goCapsule}
        >
          <Animated.View style={[styles.chevronWrap, chevronStyle]}>
            <ChevronsUp size={22} color="rgba(255,255,255,0.92)" strokeWidth={1.9} />
          </Animated.View>
          <View style={styles.goCircle}>
            <Text style={styles.goText}>Ir</Text>
          </View>
        </ScalePressable>

        {/* Puntos discretos + acceso rápido demo */}
        <View style={styles.bottomMeta}>
          <View style={styles.dotsRow}>
            {slides.map((s, i) => (
              <Dot
                key={s.title}
                i={i}
                width={width}
                scrollX={scrollX}
                onPress={() => {
                  touched.current = true;
                  goTo(i);
                }}
              />
            ))}
          </View>

          <Pressable
            onPress={onDemo}
            hitSlop={10}
            style={({ pressed }) => [{ opacity: pressed ? 0.55 : 0.8 }]}
          >
            <Text style={styles.demoLink}>Explorar cuenta demostrativa</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

function Slide({
  slide,
  i,
  width,
  compact,
  scrollX,
}: {
  slide: OnboardingSlide;
  i: number;
  width: number;
  compact: boolean;
  scrollX: SharedValue<number>;
}) {
  const range = [(i - 1) * width, i * width, (i + 1) * width];

  const photoStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(scrollX.value, range, [-width * 0.25, 0, width * 0.25], Extrapolation.CLAMP) },
      { scale: interpolate(scrollX.value, range, [1.1, 1.03, 1.1], Extrapolation.CLAMP) },
    ],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollX.value, range, [0, 1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollX.value, range, [18, 0, 18], Extrapolation.CLAMP) },
    ],
  }));

  return (
    <View style={[styles.slide, { width }]}>
      <Animated.Image source={slide.photo} style={[styles.photo, photoStyle]} resizeMode="cover" />
      <GradientOverlay stops={SLIDE_GRADIENT} />

      {/* Titular grande apilado a la izquierda (estilo Explore / Pure / Nature / WITH US) */}
      <SafeAreaView edges={["top"]} style={styles.copySafe} pointerEvents="none">
        <Animated.View
          style={[
            styles.copyWrap,
            { marginTop: compact ? 64 : 84 },
            textStyle,
          ]}
        >
          <Text style={[styles.title, compact && { fontSize: 38, lineHeight: 42 }]}>
            {slide.title}
          </Text>
          <Text style={styles.eyebrow}>{slide.eyebrow}</Text>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

function Dot({
  i,
  width,
  scrollX,
  onPress,
}: {
  i: number;
  width: number;
  scrollX: SharedValue<number>;
  onPress: () => void;
}) {
  const style = useAnimatedStyle(() => {
    const range = [(i - 1) * width, i * width, (i + 1) * width];
    return {
      width: interpolate(scrollX.value, range, [6, 22, 6], Extrapolation.CLAMP),
      opacity: interpolate(scrollX.value, range, [0.38, 1, 0.38], Extrapolation.CLAMP),
    };
  });
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityLabel={`Ir a la diapositiva ${i + 1}`}>
      <Animated.View style={[styles.dot, style]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#07151A",
  },
  flex: { flex: 1 },
  slide: {
    flex: 1,
    overflow: "hidden",
    backgroundColor: "#07151A",
  },
  photo: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 24,
    right: 24,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  brandText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  skipBtn: {
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  skipText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  copySafe: {
    flex: 1,
  },
  copyWrap: {
    paddingHorizontal: 26,
    gap: 10,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 45,
    fontWeight: "800",
    letterSpacing: -1.4,
    lineHeight: 49,
  },
  eyebrow: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 13.5,
    fontWeight: "600",
    letterSpacing: 2.6,
    marginLeft: 44,
    marginTop: 2,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingBottom: 18,
    gap: 16,
  },
  goCapsule: {
    width: 70,
    height: 128,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.26)",
    paddingVertical: 7,
    alignItems: "center",
    justifyContent: "space-between",
  },
  chevronWrap: {
    marginTop: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  goCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  goText: {
    color: "#0E2026",
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  bottomMeta: {
    alignItems: "center",
    gap: 10,
  },
  dotsRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  dot: {
    height: 5,
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
  },
  demoLink: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 0.2,
  },
});
