import React, { useMemo, useRef, useState } from "react";
import { PanResponder, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Eraser } from "lucide-react-native";
import { useAppState } from "../state/AppState";

const W = 320;
const H = 140;

/**
 * Firma digital dibujada con el dedo. Se guarda como texto compacto:
 * "320x140|M10 20L12 22…|M…" (tamaño del lienzo y un trazo por línea).
 */
export function SignaturePad({ onChange }: { onChange: (signature: string | null) => void }) {
  const { theme } = useAppState();
  const [paths, setPaths] = useState<string[]>([]);
  const pathsRef = useRef<string[]>([]);
  const current = useRef<string>("");
  const update = (list: string[]) => {
    pathsRef.current = list;
    setPaths(list);
  };
  const box = useRef({ w: W, h: H });

  const emit = (list: string[]) => onChange(list.length ? `${W}x${H}|${list.join("|")}` : null);
  const point = (x: number, y: number) => {
    const sx = (x / box.current.w) * W;
    const sy = (y / box.current.h) * H;
    return `${sx.toFixed(1)} ${sy.toFixed(1)}`;
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          current.current = `M${point(e.nativeEvent.locationX, e.nativeEvent.locationY)}`;
          update([...pathsRef.current, current.current]);
        },
        onPanResponderMove: (e) => {
          current.current += `L${point(e.nativeEvent.locationX, e.nativeEvent.locationY)}`;
          update([...pathsRef.current.slice(0, -1), current.current]);
        },
        onPanResponderRelease: () => emit(pathsRef.current),
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <View style={{ gap: 6 }}>
      <View
        {...responder.panHandlers}
        onLayout={(e) => {
          box.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height };
        }}
        style={[styles.pad, { borderColor: theme.line, backgroundColor: theme.isDark ? "#0E1F25" : "#FFFFFF" }]}
      >
        <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
          {paths.map((d, i) => (
            <Path key={i} d={d} stroke={theme.ink} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ))}
        </Svg>
        {paths.length === 0 && (
          <Text pointerEvents="none" style={[styles.hint, { color: theme.muted }]}>
            Firma aquí con el dedo
          </Text>
        )}
        <View pointerEvents="none" style={[styles.baseline, { backgroundColor: theme.line }]} />
      </View>
      <Pressable
        onPress={() => {
          update([]);
          emit([]);
        }}
        style={styles.clear}
        accessibilityRole="button"
      >
        <Eraser size={14} color={theme.secondary} />
        <Text style={{ color: theme.secondary, fontWeight: "700", fontSize: 12.5 }}>Borrar firma</Text>
      </Pressable>
    </View>
  );
}

/** Dibuja una firma guardada con SignaturePad. */
export function SignatureView({ signature, height = 90 }: { signature: string; height?: number }) {
  const { theme } = useAppState();
  const [size, ...paths] = signature.split("|");
  const [w, h] = size.split("x").map(Number);
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${w || W} ${h || H}`}>
      {paths.map((d, i) => (
        <Path key={i} d={d} stroke={theme.ink} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  pad: { height: H, borderWidth: 1, borderRadius: 14, overflow: "hidden" },
  hint: { position: "absolute", alignSelf: "center", top: H / 2 - 10, fontSize: 13 },
  baseline: { position: "absolute", left: 24, right: 24, bottom: 34, height: 1 },
  clear: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-end", padding: 4 },
});
