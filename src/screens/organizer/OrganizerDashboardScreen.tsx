import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  Award,
  BarChart3,
  BellRing,
  CalendarCog,
  ChevronRight,
  QrCode,
  ShieldCheck,
  Sparkles,
  TentTree,
  UserRound,
  Users,
} from "lucide-react-native";
import { camporeeInfo, clubsCatalog } from "../../data";
import { useAppState } from "../../state/AppState";
import { ListRow, ProgressBar, SectionTitle } from "../../components/ui";

export function OrganizerDashboardScreen() {
  const {
    theme,
    navigate,
    setRole,
    roster,
    specialties,
    notifications,
    rankedClubs,
  } = useAppState();

  const checkedInRoster = roster.filter((r) => r.checkedIn).length;
  const totalPresent = 992 + checkedInRoster;
  const attendancePct = Math.round((totalPresent / camporeeInfo.participantsCount) * 100);
  const pendingSpecs = specialties.filter((s) => s.validationStatus === "pending").length;

  const opsRows = [
    {
      icon: Users,
      title: "Participantes y clubes",
      detail: `${checkedInRoster}/${roster.length} en bloque · ${camporeeInfo.clubsCount} clubes`,
      screen: "organizer-roster" as const,
    },
    {
      icon: Sparkles,
      title: "Evaluar competencias y especialidades",
      detail: `Ranking en vivo (${rankedClubs.length} clubes) y aprobación`,
      badge: pendingSpecs > 0 ? `${pendingSpecs} pend.` : undefined,
      screen: "organizer-eval" as const,
    },
    {
      icon: CalendarCog,
      title: "Eventos, noticias y alertas",
      detail: `Horarios, comunicados · ${notifications.length} avisos`,
      screen: "organizer-content" as const,
    },
    {
      icon: BellRing,
      title: "Centro de notificaciones",
      detail: "Revisar historial de alertas",
      screen: "notifications" as const,
    },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.headRow}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <ShieldCheck size={12} color={theme.secondary} />
            <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary, letterSpacing: 0.9 }}>
              PANEL ORGANIZADORES
            </Text>
          </View>
          <Text style={{ fontSize: 22, fontWeight: "700", color: theme.ink, marginTop: 2, letterSpacing: -0.4 }}>
            {camporeeInfo.name}
          </Text>
          <Text style={{ fontSize: 12.5, color: theme.muted }}>
            Día {camporeeInfo.currentDay} de {camporeeInfo.totalDays} · Operaciones en vivo
          </Text>
        </View>
        <Pressable
          onPress={() => setRole("participant")}
          style={[
            styles.roleBtn,
            { backgroundColor: theme.surface, borderColor: theme.line },
          ]}
        >
          <UserRound size={13} color={theme.secondary} />
          <Text style={{ fontSize: 11.5, fontWeight: "600", color: theme.ink }}>Participante</Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.kpiStrip,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        <View style={styles.kpiCell}>
          <Text style={{ fontSize: 10, fontWeight: "700", color: theme.muted, letterSpacing: 0.7 }}>
            PARTICIPANTES
          </Text>
          <Text style={{ fontSize: 22, fontWeight: "700", color: theme.ink, marginTop: 3 }}>
            {camporeeInfo.participantsCount.toLocaleString("es-DO")}
          </Text>
          <Text style={{ fontSize: 11.5, fontWeight: "600", color: theme.secondary, marginTop: 2 }}>
            {totalPresent} presentes hoy
          </Text>
        </View>
        <View style={[styles.kpiDivider, { backgroundColor: theme.line }]} />
        <View style={styles.kpiCell}>
          <Text style={{ fontSize: 10, fontWeight: "700", color: theme.muted, letterSpacing: 0.7 }}>
            CLUBES
          </Text>
          <Text style={{ fontSize: 22, fontWeight: "700", color: theme.ink, marginTop: 3 }}>
            {camporeeInfo.clubsCount}
          </Text>
          <Text style={{ fontSize: 11.5, color: theme.muted, marginTop: 2 }}>
            {camporeeInfo.districtsCount} distritos · {clubsCatalog.length} muestra
          </Text>
        </View>
      </View>

      <Pressable onPress={() => navigate("scanner")} style={styles.scanCta}>
        <View style={styles.scanIcon}>
          <QrCode size={21} color="#102C36" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: "#EFC43B", fontSize: 9.5, fontWeight: "700", letterSpacing: 1 }}>
            CONTROL DE ASISTENCIA
          </Text>
          <Text style={{ color: "#F7F8F5", fontSize: 15.5, fontWeight: "700", marginTop: 2 }}>
            Escanear credenciales QR
          </Text>
          <Text style={{ color: "rgba(247,248,245,0.72)", fontSize: 12 }}>
            Registro consecutivo · Validación manual
          </Text>
        </View>
        <ChevronRight size={18} color="rgba(247,248,245,0.65)" />
      </Pressable>

      <View style={{ gap: 8 }}>
        <SectionTitle title="Gestión operativa" />
        <View
          style={[
            styles.groupCard,
            { backgroundColor: theme.surface, borderColor: theme.line },
          ]}
        >
          {opsRows.map((row, idx) => {
            const Icon = row.icon;
            return (
              <View key={row.screen}>
                <ListRow
                  grouped
                  icon={<Icon size={17} color={theme.secondary} strokeWidth={1.9} />}
                  title={row.title}
                  detail={row.detail}
                  badge={row.badge}
                  onPress={() => navigate(row.screen)}
                />
                {idx < opsRows.length - 1 && (
                  <View style={[styles.divider, { backgroundColor: theme.line }]} />
                )}
              </View>
            );
          })}
        </View>
      </View>

      <View
        style={[
          styles.statsCard,
          { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
          <BarChart3 size={16} color={theme.secondary} />
          <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
            Estadísticas del camporee
          </Text>
        </View>
        <ProgressBar value={attendancePct} label="Asistencia general del sábado" />
        <ProgressBar value={91} label="Clubes acreditados con inspección" />
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 2 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <TentTree size={13} color={theme.secondary} />
            <Text style={{ fontSize: 12, color: theme.muted }}>0 incidentes mayores</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
            <Award size={13} color={theme.amber} />
            <Text style={{ fontSize: 12, color: theme.muted }}>428 insignias</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 15, paddingBottom: 32 },
  headRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  roleBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  kpiStrip: {
    flexDirection: "row",
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
  },
  kpiCell: { flex: 1, paddingHorizontal: 14 },
  kpiDivider: { width: StyleSheet.hairlineWidth, marginVertical: 4 },
  scanCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#102C36",
    padding: 15,
    borderRadius: 16,
  },
  scanIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#EFC43B",
    alignItems: "center",
    justifyContent: "center",
  },
  groupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },
  statsCard: { borderRadius: 16, borderWidth: 1, padding: 15 },
});
