import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { ChevronRight, Compass, Crown, Flame, Footprints, Gem, Mountain, Shield, Sprout, Star } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { rankFor, type Rank, type XpBreakdown } from "../services/rankService";

const RANK_ICONS = { Sprout, Footprints, Compass, Mountain, Shield, Flame, Star, Crown, Gem };

export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/** Foto de perfil o, si no hay, iniciales. Opcionalmente con el aro del color del rango. */
export function Avatar({ name, photoUrl, size = 44, ring }: { name: string; photoUrl?: string | null; size?: number; ring?: string }) {
  const { theme } = useAppState();
  const inner = ring ? size - 6 : size;
  const body = photoUrl ? (
    <Image source={{ uri: photoUrl }} style={{ width: inner, height: inner, borderRadius: inner / 2 }} />
  ) : (
    <View style={{ width: inner, height: inner, borderRadius: inner / 2, backgroundColor: theme.primary, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: theme.primaryInk, fontWeight: "800", fontSize: inner * 0.36 }}>{initialsOf(name)}</Text>
    </View>
  );
  if (!ring) return body;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: ring, alignItems: "center", justifyContent: "center" }}>
      {body}
    </View>
  );
}

export function RankIcon({ rank, size = 18, color }: { rank: Rank; size?: number; color?: string }) {
  const Icon = RANK_ICONS[rank.icon];
  return <Icon size={size} color={color ?? rank.color} />;
}

/** Tarjeta de rango: insignia, nombre, XP y barra hasta el siguiente rango. */
export function RankCard({ xp, onPress, compact }: { xp: XpBreakdown; onPress?: () => void; compact?: boolean }) {
  const { theme } = useAppState();
  const st = rankFor(xp.total);
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [styles.rankCard, { backgroundColor: theme.surface, borderColor: st.rank.color, opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={[styles.rankBadge, { backgroundColor: `${st.rank.color}22`, borderColor: st.rank.color }]}>
          <RankIcon rank={st.rank} size={24} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8, color: theme.muted }}>RANGO {st.index + 1}</Text>
          <Text style={{ fontSize: 18, fontWeight: "800", color: st.rank.color, letterSpacing: -0.3 }}>{st.rank.name}</Text>
          {!compact && <Text style={{ fontSize: 12, color: theme.muted }}>{st.rank.motto}</Text>}
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={{ fontSize: 18, fontWeight: "800", color: theme.ink }}>{xp.total.toLocaleString("es-DO")}</Text>
          <Text style={{ fontSize: 11, color: theme.muted }}>XP</Text>
        </View>
        {onPress ? <ChevronRight size={16} color={theme.muted} /> : null}
      </View>
      <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
        <View style={[styles.fill, { width: `${Math.round(st.progress * 100)}%`, backgroundColor: st.rank.color }]} />
      </View>
      <Text style={{ fontSize: 11.5, color: theme.muted }}>
        {st.next ? `${st.toNext.toLocaleString("es-DO")} XP para ${st.next.name}` : "¡Rango máximo alcanzado!"}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rankCard: { borderWidth: 1.5, borderRadius: 18, padding: 14, gap: 10 },
  rankBadge: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
});
