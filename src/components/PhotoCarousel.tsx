import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageResizeMode,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";

/**
 * Carrusel de fotos: se desliza a la izquierda o a la derecha para cambiar de foto
 * (y con flechas en pantallas grandes). Mide su propio ancho, así ocupa todo el
 * espacio disponible en cualquier tamaño de pantalla.
 */
export function PhotoCarousel({
  uris,
  index,
  onIndexChange,
  onPressItem,
  height = 230,
  resizeMode = "cover",
  rounded = true,
  dark = false,
}: {
  uris: string[];
  index: number;
  onIndexChange: (i: number) => void;
  onPressItem?: (i: number) => void;
  height?: number | "100%";
  resizeMode?: ImageResizeMode;
  rounded?: boolean;
  /** Fondo oscuro (visor a pantalla completa). */
  dark?: boolean;
}) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [width, setWidth] = useState(0);
  const current = useRef(index);
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (settle.current) clearTimeout(settle.current);
  }, []);

  // Si el índice cambia desde fuera (miniatura tocada, flechas), mover el carrusel.
  useEffect(() => {
    if (!width || current.current === index) return;
    current.current = index;
    ref.current?.scrollTo({ x: index * width, animated: true });
  }, [index, width]);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w && w !== width) {
      setWidth(w);
      // Mantener la foto actual al cambiar de tamaño (girar el celular, redimensionar).
      requestAnimationFrame(() => ref.current?.scrollTo({ x: current.current * w, animated: false }));
    }
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!width) return;
    const i = Math.max(0, Math.min(uris.length - 1, Math.round(e.nativeEvent.contentOffset.x / width)));
    if (i !== current.current) {
      current.current = i;
      onIndexChange(i);
    }
  };

  const go = (i: number) => {
    const next = Math.max(0, Math.min(uris.length - 1, i));
    current.current = next;
    ref.current?.scrollTo({ x: next * width, animated: true });
    onIndexChange(next);
  };

  return (
    <View onLayout={onLayout} style={[{ height, width: "100%" }, rounded && styles.rounded, !dark && styles.bg]}>
      {width > 0 && (
        <ScrollView
          ref={ref}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
          // En la web no hay «momentum»: se detecta el final del deslizamiento con el scroll.
          // Se espera a que el desplazamiento se detenga para no saltar de foto a mitad del gesto.
          onScroll={(e) => {
            if (Platform.OS !== "web" || !width) return;
            const x = e.nativeEvent.contentOffset.x;
            if (settle.current) clearTimeout(settle.current);
            settle.current = setTimeout(() => {
              settle.current = null;
              onScrollEnd({ nativeEvent: { contentOffset: { x, y: 0 } } } as NativeSyntheticEvent<NativeScrollEvent>);
            }, 140);
          }}
          scrollEventThrottle={64}
          contentOffset={{ x: index * width, y: 0 }}
        >
          {uris.map((uri, i) => (
            <Pressable
              key={`${uri}-${i}`}
              onPress={onPressItem ? () => onPressItem(i) : undefined}
              disabled={!onPressItem}
              accessibilityRole={onPressItem ? "imagebutton" : "image"}
              accessibilityLabel={`Foto ${i + 1} de ${uris.length}`}
              style={{ width, height: "100%" }}
            >
              <Image source={{ uri }} style={{ width: "100%", height: "100%" }} resizeMode={resizeMode} />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {uris.length > 1 && (
        <>
          {index > 0 && (
            <Pressable onPress={() => go(index - 1)} style={[styles.arrow, { left: 8 }]} accessibilityLabel="Foto anterior" hitSlop={8}>
              <ChevronLeft size={20} color="#FFFFFF" />
            </Pressable>
          )}
          {index < uris.length - 1 && (
            <Pressable onPress={() => go(index + 1)} style={[styles.arrow, { right: 8 }]} accessibilityLabel="Foto siguiente" hitSlop={8}>
              <ChevronRight size={20} color="#FFFFFF" />
            </Pressable>
          )}
          {uris.length <= 12 && (
            <View style={styles.footer} pointerEvents="none">
              <View style={styles.dots}>
                {uris.map((_, i) => (
                  <View key={i} style={[styles.dot, i === index && styles.dotOn]} />
                ))}
              </View>
            </View>
          )}
          <Text style={[styles.count, dark && styles.countLeft]} pointerEvents="none">
            {index + 1} / {uris.length}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rounded: { borderRadius: 16, overflow: "hidden" },
  bg: { backgroundColor: "rgba(16,44,54,0.08)" },
  arrow: {
    position: "absolute",
    top: "50%",
    marginTop: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  // En el visor la esquina derecha la ocupa el botón de cerrar.
  countLeft: { right: undefined, left: 12 },
  dots: { flexDirection: "row", gap: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.5)" },
  dotOn: { width: 16, backgroundColor: "#FFFFFF" },
  count: {
    position: "absolute",
    top: 10,
    right: 10,
    color: "#FFFFFF",
    fontSize: 11.5,
    fontWeight: "700",
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
  },
});
