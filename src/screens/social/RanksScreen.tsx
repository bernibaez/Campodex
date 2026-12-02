import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Award, CalendarCheck, ClipboardCheck, Lock, Medal, Target, Users } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAppState } from "../../state/AppState";
import { PageHeader } from "../../components/ui";
import { RankCard, RankIcon } from "../../components/SocialUI";
import { MISSIONS, RANKS, XP_RULES, rankFor } from "../../services/rankService";
import { useMyXp } from "../../state/socialNav";

/** Mi rango, de dónde sale mi XP y la escalera completa de rangos. */
export function RanksScreen() {
  const { theme } = useAppState();
  const xp = useMyXp();
  const st = rankFor(xp.total);

  const sources = [
    { icon: Award, label: `Especialidades (${xp.honorCount})`, value: xp.honors },
    { icon: Medal, label: `Maestrías completas (${xp.masterCount})`, value: xp.masters },
    { icon: CalendarCheck, label: "Actividades de camporee", value: xp.events },
    { icon: Users, label: "Reuniones del club", value: xp.meetings },
    { icon: ClipboardCheck, label: "Tareas asignadas", value: xp.tasks },
    { icon: Target, label: "Misiones diarias", value: xp.missions },
  ];

  const rules = [
    ["Especialidad nivel 1", XP_RULES.honorByLevel[1]],
    ["Especialidad nivel 2", XP_RULES.honorByLevel[2]],
    ["Especialidad nivel 3 / avanzada", XP_RULES.honorByLevel[3]],
    ["Maestría completa (extra)", XP_RULES.masterComplete],
    ["Asistir a una actividad del camporee", XP_RULES.camporeeActivity],
    ["Asistir a una reunión del club", XP_RULES.clubMeeting],
  ] as const;

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader title="Rangos" subtitle="Gana XP con especialidades, reuniones y tareas" back />
      <RankCard xp={xp} />

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Text style={[styles.section, { color: theme.ink }]}>Tu XP</Text>
        {sources.map(({ icon: Icon, label, value }) => (
          <View key={label} style={styles.row}>
            <Icon size={17} color={theme.secondary} />
            <Text style={{ flex: 1, color: theme.ink, fontSize: 14 }}>{label}</Text>
            <Text style={{ color: theme.ink, fontWeight: "800" }}>{value.toLocaleString("es-DO")}</Text>
          </View>
        ))}
      </View>

      <Text style={[styles.section, { color: theme.ink }]}>Todos los rangos</Text>
      <View style={{ gap: 8 }}>
        {RANKS.map((r, i) => {
          const reached = i <= st.index;
          const current = i === st.index;
          return (
            <Animated.View
              key={r.id}
              entering={FadeInDown.delay(i * 35).duration(200)}
              style={[
                styles.rank,
                { backgroundColor: theme.surface, borderColor: current ? r.color : theme.line, borderWidth: current ? 1.5 : 1, opacity: reached ? 1 : 0.6 },
              ]}
            >
              <View style={[styles.rankBadge, { backgroundColor: `${r.color}22`, borderColor: r.color }]}>
                {reached ? <RankIcon rank={r} size={20} /> : <Lock size={16} color={theme.muted} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "800", color: reached ? r.color : theme.ink }}>
                  {r.name}
                  {current ? "  · Tú" : ""}
                </Text>
                <Text style={{ fontSize: 12, color: theme.muted }} numberOfLines={1}>
                  {r.motto}
                </Text>
              </View>
              <Text style={{ fontSize: 13, fontWeight: "700", color: theme.muted }}>{r.minXp.toLocaleString("es-DO")} XP</Text>
            </Animated.View>
          );
        })}
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Text style={[styles.section, { color: theme.ink }]}>Cómo se gana XP</Text>
        {rules.map(([label, pts]) => (
          <View key={label} style={styles.row}>
            <Text style={{ flex: 1, color: theme.ink, fontSize: 14 }}>{label}</Text>
            <Text style={{ color: theme.secondary, fontWeight: "800" }}>+{pts}</Text>
          </View>
        ))}
        <View style={styles.row}>
          <Text style={{ flex: 1, color: theme.ink, fontSize: 14 }}>Tareas del club</Text>
          <Text style={{ color: theme.secondary, fontWeight: "800" }}>Lo que asigne el director</Text>
        </View>
        <View style={styles.row}>
          <Text style={{ flex: 1, color: theme.ink, fontSize: 14 }}>Misiones diarias</Text>
          <Text style={{ color: theme.secondary, fontWeight: "800" }}>
            Hasta +{MISSIONS.reduce((n, m) => n + m.xp, 0)} al día
          </Text>
        </View>
        <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
          Las especialidades cuentan cuando están aprobadas. Las asistencias se toman del registro de entrada.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 16, paddingBottom: 40 },
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 10 },
  section: { fontSize: 16, fontWeight: "800", letterSpacing: -0.2 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  rank: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16 },
  rankBadge: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
