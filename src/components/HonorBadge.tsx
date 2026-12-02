import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { Award, BadgeCheck } from "lucide-react-native";
import { HONOR_BADGES } from "../data/honorBadges";
import type { Honor } from "../services/honorService";

/**
 * Insignia oficial de una especialidad (assets/badges). Si no hay imagen,
 * muestra un ícono con el color de la categoría. Las obtenidas llevan una marca.
 */
export function HonorBadge({
  honor,
  color,
  earned,
  size = 44,
  onColor = false,
}: {
  honor: Honor;
  color: string;
  earned: boolean;
  size?: number;
  /** true cuando va sobre un fondo del color de la categoría (tarjeta obtenida) */
  onColor?: boolean;
}) {
  const src = HONOR_BADGES[honor.id];
  const mark = Math.max(16, Math.round(size * 0.38));
  return (
    <View style={{ width: size, height: size }}>
      {src ? (
        <Image source={src} style={{ width: size, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors />
      ) : (
        <View
          style={[
            styles.fallback,
            {
              // Forma de parche (óvalo con borde) para que combine con las insignias reales.
              width: size,
              height: size * 0.9,
              marginTop: size * 0.05,
              borderRadius: size / 2,
              borderWidth: Math.max(2, size * 0.06),
              borderColor: onColor ? "#FFFFFF" : color,
              backgroundColor: onColor ? "rgba(255,255,255,0.2)" : earned ? color : `${color}26`,
            },
          ]}
        >
          <Award size={size * 0.46} color={onColor || earned ? "#FFFFFF" : color} />
        </View>
      )}
      {earned && (src || onColor) ? (
        <View style={[styles.mark, { width: mark, height: mark, borderRadius: mark / 2, backgroundColor: onColor ? "#FFFFFF" : color }]}>
          <BadgeCheck size={mark * 0.78} color={onColor ? color : "#FFFFFF"} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: { alignItems: "center", justifyContent: "center" },
  mark: { position: "absolute", right: -3, bottom: -3, alignItems: "center", justifyContent: "center" },
});
