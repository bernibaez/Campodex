import React from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Compass, Flag, Handshake, Map, Mountain, Users } from "lucide-react-native";
import type { ClassIconKey, PathfinderClass } from "../data/clasesProgresivas";

const ICONS: Record<ClassIconKey, typeof Compass> = {
  handshake: Handshake,
  users: Users,
  compass: Compass,
  map: Map,
  mountain: Mountain,
  flag: Flag,
};

/** Emblema de la clase: escudo con el color de la clase y su ícono. Diseño propio de CampoDex. */
export function ClassBadge({ cls, size = 56, muted = false }: { cls: PathfinderClass; size?: number; muted?: boolean }) {
  const Icon = ICONS[cls.icon];
  const fill = muted ? "#C9CDD2" : cls.color;
  return (
    <View style={{ width: size, height: size * 1.1, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size * 1.1} viewBox="0 0 100 110" style={{ position: "absolute" }}>
        <Path
          d="M50 4 L92 18 Q94 19 94 22 L94 52 Q94 84 51 106 Q50 107 49 106 Q6 84 6 52 L6 22 Q6 19 8 18 Z"
          fill={fill}
        />
        <Path
          d="M50 12 L86 24 L86 52 Q86 78 50 97 Q14 78 14 52 L14 24 Z"
          fill="none"
          stroke={muted ? "#FFFFFF" : cls.ink}
          strokeOpacity={0.45}
          strokeWidth={3}
        />
      </Svg>
      {/* En web lo absoluto se pinta encima de lo estático: la View lo pone por delante del escudo. */}
      <View style={{ marginTop: -size * 0.06 }}>
        <Icon size={size * 0.4} color={muted ? "#FFFFFF" : cls.ink} strokeWidth={2.2} />
      </View>
    </View>
  );
}
