import React, { useId } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

export interface GradientStop {
  offset: string;
  color: string;
  opacity: number;
}

/**
 * Degradado vectorial real (sin bandas ni cortes horizontales) usando react-native-svg.
 * Funciona idéntico en iOS, Android y Web.
 */
export function GradientOverlay({
  stops,
  style,
}: {
  stops: GradientStop[];
  style?: StyleProp<ViewStyle>;
}) {
  const rawId = useId();
  const gradId = `grad_${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <View pointerEvents="none" style={[styles.fill, style]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            {stops.map((s) => (
              <Stop
                key={`${s.offset}-${s.opacity}`}
                offset={s.offset}
                stopColor={s.color}
                stopOpacity={s.opacity}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${gradId})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
});
