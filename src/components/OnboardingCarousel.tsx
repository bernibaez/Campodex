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
  type SharedValue,
} from "react-native-reanimated";
import { ArrowRight, Compass, Sparkles, type LucideIcon } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppState } from "../state/AppState";
import { Button } from "./ui";

export interface OnboardingSlide {
  icon: LucideIcon;
  photo: ImageSourcePropType;
  eyebrow: string;
  title: string;
  description: string;
}

const AUTO_ADVANCE_MS = 5500;

/**
 * Carrusel de bienvenida: se desliza con el dedo (o avanza solo), la foto se mueve
 * con efecto de profundidad y el texto aparece con un fundido suave.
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
  const { theme } = useAppState();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const scrollX = useSharedValue(0);
  const lastIndex = useSharedValue(0);
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const touched = useRef(false);

  // La diapositiva actual sale SIEMPRE del desplazamiento real (dedo, botón o avance automático).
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

  // Avance automático suave mientras nadie toca el carrusel.
  useEffect(() => {
    if (reduced) return;
    const id = setInterval(() => {
      if (touched.current) return;
      if (indexRef.current < slides.length - 1) goTo(indexRef.current + 1);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, slides.length, width]);

  const isLast = index >= slides.length - 1;

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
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
          <Slide key={slide.title} slide={slide} i={i} width={width} scrollX={scrollX} />
        ))}
      </Animated.ScrollView>

      {/* Capa fija sobre las fotos: marca, "Omitir" y puntos */}
      <SafeAreaView edges={["top"]} style={styles.topBar} pointerEvents="box-none">
        <View style={styles.badge}>
          <Compass size={14} color="#EFC43B" />
          <Text style={styles.badgeText}>CampoDex</Text>
        </View>
        <Pressable onPress={onFinish} style={styles.skipBtn} accessibilityRole="button">
          <Text style={styles.skipText}>Omitir</Text>
        </Pressable>
      </SafeAreaView>

      <SafeAreaView edges={["bottom"]} style={styles.footer}>
        <View style={styles.dotsRow}>
          {slides.map((s, i) => (
            <Dot key={s.title} i={i} width={width} scrollX={scrollX} onPress={() => goTo(i)} />
          ))}
        </View>
        <Button
          fullWidth
          onPress={() => {
            touched.current = true;
            if (isLast) onFinish();
            else goTo(index + 1);
          }}
        >
          <Text style={{ color: theme.primaryInk, fontWeight: "700" }}>
            {isLast ? "Comenzar ahora" : "Continuar"}
          </Text>
          <ArrowRight size={16} color={theme.primaryInk} />
        </Button>
        <Button fullWidth variant="secondary" onPress={onDemo}>
          <Sparkles size={15} color={theme.amber} />
          <Text style={{ color: theme.ink, fontWeight: "600" }}>Probar la cuenta demostrativa</Text>
        </Button>
      </SafeAreaView>
    </View>
  );
}

function Slide({
  slide,
  i,
  width,
  scrollX,
}: {
  slide: OnboardingSlide;
  i: number;
  width: number;
  scrollX: SharedValue<number>;
}) {
  const { theme } = useAppState();
  const Icon = slide.icon;
  const range = [(i - 1) * width, i * width, (i + 1) * width];

  // La foto se desplaza más despacio que el dedo (profundidad) y se acerca un poco al centrarse.
  const photoStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(scrollX.value, range, [-width * 0.35, 0, width * 0.35], Extrapolation.CLAMP) },
      { scale: interpolate(scrollX.value, range, [1.15, 1.04, 1.15], Extrapolation.CLAMP) },
    ],
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollX.value, range, [0, 1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(scrollX.value, range, [24, 0, 24], Extrapolation.CLAMP) },
      { translateX: interpolate(scrollX.value, range, [width * 0.15, 0, -width * 0.15], Extrapolation.CLAMP) },
    ],
  }));

  return (
    <View style={{ width, flex: 1 }}>
      <View style={styles.photoWrap}>
        <Animated.Image source={slide.photo} style={[styles.photo, photoStyle]} resizeMode="cover" />
        <View style={styles.photoShade} />
      </View>
      <Animated.View style={[styles.body, textStyle]}>
        <View style={[styles.slideIcon, { backgroundColor: theme.secondarySoft }]}>
          <Icon size={20} color={theme.secondary} />
        </View>
        <Text style={[styles.eyebrow, { color: theme.secondary }]}>{slide.eyebrow}</Text>
        <Text style={[styles.title, { color: theme.ink }]}>{slide.title}</Text>
        <Text style={[styles.desc, { color: theme.muted }]}>{slide.description}</Text>
      </Animated.View>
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
      width: interpolate(scrollX.value, range, [8, 28, 8], Extrapolation.CLAMP),
      opacity: interpolate(scrollX.value, range, [0.35, 1, 0.35], Extrapolation.CLAMP),
    };
  });
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityLabel={`Ir a la diapositiva ${i + 1}`}>
      <Animated.View style={[styles.dot, style]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  photoWrap: { height: "52%", minHeight: 280, overflow: "hidden", backgroundColor: "#102C36" },
  photo: { width: "100%", height: "100%" },
  photoShade: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(16,44,54,0.42)",
  },
  topBar: {
    position: "absolute",
    top: 0,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 10,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(16,44,54,0.65)",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  badgeText: { color: "#F7F8F5", fontSize: 11.5, fontWeight: "700" },
  skipBtn: {
    backgroundColor: "rgba(247,248,245,0.18)",
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  skipText: { color: "#F7F8F5", fontSize: 12, fontWeight: "600" },
  body: { paddingHorizontal: 24, paddingTop: 22 },
  slideIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  eyebrow: { fontSize: 10.5, fontWeight: "800", letterSpacing: 1.4 },
  title: { fontSize: 27, fontWeight: "800", letterSpacing: -0.7, marginTop: 6 },
  desc: { fontSize: 14.5, lineHeight: 22, marginTop: 8 },
  footer: { paddingHorizontal: 24, paddingBottom: 12, gap: 10 },
  dotsRow: { flexDirection: "row", gap: 6, justifyContent: "center", marginBottom: 6 },
  dot: { height: 7, borderRadius: 999, backgroundColor: "#EFC43B" },
});
