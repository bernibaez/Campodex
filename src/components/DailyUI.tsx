import React, { useState } from "react";
import { Linking, Platform, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { BookOpen, Check, ChevronRight, Share2, Sparkles, Target } from "lucide-react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useAppState } from "../state/AppState";
import { reflexionDelDia, textoParaCompartir } from "../data/reflexiones";
import { MISSIONS, type MissionId } from "../services/rankService";
import { missionService } from "../services/missionService";
import { useSocialCtx, useTodayMissions } from "../state/socialNav";
import type { Screen } from "../types";

/** Comparte un texto: hoja nativa en el teléfono; en la web, Web Share o WhatsApp Web. */
async function shareText(message: string): Promise<boolean> {
  if (Platform.OS === "web") {
    const nav = (globalThis as { navigator?: { share?: (d: { text: string }) => Promise<void> } }).navigator;
    if (nav?.share) {
      try {
        await nav.share({ text: message });
        return true;
      } catch {
        return false;
      }
    }
    await Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`);
    return true;
  }
  const res = await Share.share({ message });
  // En Android siempre llega "sharedAction"; en iOS "dismissedAction" si se cancela.
  return res.action === Share.sharedAction;
}

/** Versículo del día con su idea, y botones para marcarla leída y compartirla. */
export function ReflectionCard() {
  const { notify } = useAppState();
  const ctx = useSocialCtx();
  const done = useTodayMissions();
  const r = reflexionDelDia();
  const [busy, setBusy] = useState(false);
  const read = done.includes("reflexion-leer");
  const shared = done.includes("reflexion-compartir");

  const share = async () => {
    setBusy(true);
    try {
      const ok = await shareText(textoParaCompartir(r));
      if (ok) {
        await missionService.claim(ctx, "reflexion-leer");
        await missionService.claim(ctx, "reflexion-compartir");
      }
    } catch {
      notify("No se pudo abrir el menú para compartir");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.hero}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={styles.heroBadge}>
          <BookOpen size={11} color="#102C36" />
          <Text style={styles.heroBadgeText}>REFLEXIÓN DEL DÍA</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Text style={styles.heroRef}>{r.ref}</Text>
      </View>
      <Text style={styles.heroVerse}>«{r.text}»</Text>
      <Text style={styles.heroIdea}>{r.idea}</Text>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
        <Pressable
          onPress={() => missionService.claim(ctx, "reflexion-leer")}
          disabled={read}
          style={[styles.heroBtn, { backgroundColor: read ? "rgba(239,196,59,0.18)" : "rgba(247,248,245,0.12)" }]}
        >
          {read ? <Check size={15} color="#EFC43B" /> : <Sparkles size={15} color="#F7F8F5" />}
          <Text style={[styles.heroBtnText, { color: read ? "#EFC43B" : "#F7F8F5" }]}>{read ? "Leída" : "Amén · +5 XP"}</Text>
        </Pressable>
        <Pressable onPress={share} disabled={busy} style={[styles.heroBtn, { backgroundColor: "#EFC43B", flex: 1.3 }]}>
          <Share2 size={15} color="#102C36" />
          <Text style={[styles.heroBtnText, { color: "#102C36" }]}>{shared ? "Compartir otra vez" : "Compartir · +10 XP"}</Text>
        </Pressable>
      </View>
      <Text style={styles.attrib}>Reina-Valera 1960 · Sociedades Bíblicas Unidas</Text>
    </View>
  );
}

const MISSION_TARGET: Partial<Record<MissionId, Screen>> = {
  "mensaje-amigo": "social",
  especialidad: "specialties",
  agenda: "agenda",
};

/** Lista de misiones de hoy con su XP. */
export function MissionsCard({ onReflection }: { onReflection?: () => void }) {
  const { theme, navigate } = useAppState();
  const done = useTodayMissions();
  const total = MISSIONS.reduce((n, m) => n + m.xp, 0);
  const earned = MISSIONS.filter((m) => done.includes(m.id)).reduce((n, m) => n + m.xp, 0);
  const pct = Math.round((earned / total) * 100);

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Target size={17} color={theme.secondary} />
        <Text style={{ flex: 1, fontSize: 16, fontWeight: "800", color: theme.ink }}>Misiones de hoy</Text>
        <Text style={{ fontSize: 13, fontWeight: "800", color: earned === total ? theme.secondary : theme.muted }}>
          {earned}/{total} XP
        </Text>
      </View>
      <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
        <View style={[styles.fill, { width: `${pct}%`, backgroundColor: theme.secondary }]} />
      </View>
      {MISSIONS.map((m) => {
        const ok = done.includes(m.id);
        const target = MISSION_TARGET[m.id];
        const onPress = ok ? undefined : m.id.startsWith("reflexion") ? onReflection : target ? () => navigate(target) : undefined;
        return (
          <Pressable key={m.id} onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.mission, { opacity: pressed ? 0.7 : 1 }]}>
            <View style={[styles.check, ok ? { backgroundColor: theme.secondary, borderColor: theme.secondary } : { borderColor: theme.line }]}>
              {ok && (
                <Animated.View entering={FadeIn.duration(200)}>
                  <Check size={13} color="#FFFFFF" strokeWidth={3} />
                </Animated.View>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: ok ? theme.muted : theme.ink, textDecorationLine: ok ? "line-through" : "none" }}>
                {m.title}
              </Text>
              {!ok && <Text style={{ fontSize: 11.5, color: theme.muted }}>{m.hint}</Text>}
            </View>
            <Text style={{ fontSize: 12.5, fontWeight: "800", color: ok ? theme.secondary : theme.amber }}>+{m.xp}</Text>
            {onPress ? <ChevronRight size={15} color={theme.muted} /> : null}
          </Pressable>
        );
      })}
      <Text style={{ fontSize: 11.5, color: theme.muted }}>Las misiones se renuevan cada día a medianoche.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: "#0F2933", borderRadius: 22, padding: 18, gap: 11 },
  heroBadge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#EFC43B", paddingHorizontal: 10, paddingVertical: 4.5, borderRadius: 999 },
  heroBadgeText: { fontSize: 10, fontWeight: "800", color: "#0F2933", letterSpacing: 0.7 },
  heroRef: { color: "#EFC43B", fontSize: 12.5, fontWeight: "800" },
  heroVerse: { color: "#FFFFFF", fontSize: 17.5, lineHeight: 26, fontWeight: "600", letterSpacing: -0.2 },
  heroIdea: { color: "rgba(248,249,247,0.78)", fontSize: 13.5, lineHeight: 20 },
  heroBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 44, borderRadius: 14, paddingHorizontal: 12 },
  heroBtnText: { fontSize: 13, fontWeight: "800" },
  attrib: { color: "rgba(248,249,247,0.42)", fontSize: 10 },
  card: { borderWidth: 1, borderRadius: 20, padding: 16, gap: 11 },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  mission: { flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 5 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
