import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  AlertTriangle,
  Award,
  BarChart3,
  CalendarClock,
  CalendarPlus,
  CheckSquare,
  ChevronRight,
  MapPin,
  Megaphone,
  QrCode,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { useCurrentCamporee } from "../../hooks/useCurrentCamporee";
import { ProgressBar, SectionTitle } from "../../components/ui";
import { CamporeeModeBanner } from "../CamporeeGate";
import { phaseLabel } from "../../services/camporeePhase";

export function OrganizerDashboardScreen() {
  const {
    theme,
    user,
    navigate,
    roster,
    activities,
    specialties,
    rankedClubs,
    registrations,
    emergencyReports,
    camporeePhase,
    participatingClubIds,
  } = useAppState();
  const campLive = camporeePhase.phase === "live";
  const { camporee, pendingRegistrationsCount, openIncidentsCount } = useCurrentCamporee();

  const checkedInRoster = roster.filter((r) => r.checkedIn).length;
  const totalPresent = 992 + checkedInRoster;
  const attendancePct = Math.min(
    100,
    Math.round((totalPresent / Math.max(1, camporee.participantsCount)) * 100),
  );
  const liveActivities = activities.filter((a) => a.status === "now" && !a.cancelled);
  const nextActivities = activities.filter((a) => a.status === "upcoming" && !a.cancelled).slice(0, 2);
  const activeSpecsCount = specialties.length;
  const topClub = [...rankedClubs].sort((a, b) => b.score - a.score)[0];

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Operations Header */}
      <View style={styles.headRow}>
        <View style={{ flex: 1 }}>
          <View style={styles.eyebrowRow}>
            <ShieldCheck size={12} color={theme.secondary} />
            <Text style={[styles.eyebrow, { color: theme.secondary }]}>
              CENTRO DE OPERACIONES · {user.firstName.toUpperCase()}
            </Text>
          </View>
          <Text style={[styles.title, { color: theme.ink }]}>{camporee.name}</Text>
          <Text style={[styles.subtitle, { color: theme.muted }]}>
            {phaseLabel(camporeePhase, camporee.datesLabel)} · {camporee.location.split(" · ")[0]}
          </Text>
        </View>
      </View>

      <CamporeeModeBanner />

      {/* Clean 2x2 Key Indicators */}
      <View style={styles.kpiGrid}>
        <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={[styles.kpiLabel, { color: theme.muted }]}>PARTICIPANTES</Text>
          <Text style={[styles.kpiVal, { color: theme.ink }]}>
            {camporee.participantsCount.toLocaleString("es-DO")}
          </Text>
          <Text style={[styles.kpiMeta, { color: theme.secondary }]}>
            {campLive ? `${attendancePct}% asistencia hoy` : "Asistencia al empezar el camporee"}
          </Text>
        </View>

        <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={[styles.kpiLabel, { color: theme.muted }]}>CLUBES INSCRITOS</Text>
          <Text style={[styles.kpiVal, { color: theme.ink }]}>{participatingClubIds.length}</Text>
          <Text style={[styles.kpiMeta, { color: theme.muted }]}>Con inscripción aprobada</Text>
        </View>

        <Pressable
          onPress={() => navigate("org-manage")}
          style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.line }]}
        >
          <Text style={[styles.kpiLabel, { color: theme.muted }]}>INSCRIPCIONES</Text>
          <Text
            style={[
              styles.kpiVal,
              { color: pendingRegistrationsCount > 0 ? theme.amber : theme.ink },
            ]}
          >
            {pendingRegistrationsCount} pend.
          </Text>
          <Text style={[styles.kpiMeta, { color: theme.muted }]}>
            {registrations.length} solicitudes totales
          </Text>
        </Pressable>

        <Pressable
          onPress={() => navigate("org-manage")}
          style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.line }]}
        >
          <Text style={[styles.kpiLabel, { color: theme.muted }]}>INCIDENTES</Text>
          <Text
            style={[
              styles.kpiVal,
              { color: openIncidentsCount > 0 ? theme.danger : theme.secondary },
            ]}
          >
            {openIncidentsCount} abiertos
          </Text>
          <Text style={[styles.kpiMeta, { color: theme.muted }]}>
            {emergencyReports.length} registrados (demo)
          </Text>
        </Pressable>
      </View>

      {/* Primary Action: QR Scanner */}
      <Pressable onPress={() => navigate("scanner")} style={styles.scanCta}>
        <View style={styles.scanIcon}>
          <QrCode size={21} color="#102C36" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.scanEyebrow}>CONTROL DE ASISTENCIA</Text>
          <Text style={styles.scanTitle}>Escanear credenciales CampID</Text>
          <Text style={styles.scanSub}>
            {campLive ? "Puerta y eventos · Prevención de duplicados" : "Puerta cerrada hasta que empiece el camporee"}
          </Text>
        </View>
        <ChevronRight size={18} color="rgba(247,248,245,0.65)" />
      </Pressable>

      <Pressable onPress={() => navigate("honor-award")} style={[styles.scanCta, { backgroundColor: "#2D6A4F" }]}>
        <View style={styles.scanIcon}>
          <Award size={21} color="#102C36" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.scanEyebrow}>ESPECIALIDADES</Text>
          <Text style={styles.scanTitle}>Aprobar especialidades por QR</Text>
          <Text style={styles.scanSub}>Con firma digital o foto de la firma del Guía Mayor</Text>
        </View>
        <ChevronRight size={18} color="rgba(247,248,245,0.65)" />
      </Pressable>

      {/* Operational Alerts Banner when pending items exist */}
      {(pendingRegistrationsCount > 0 || openIncidentsCount > 0) && (
        <Pressable
          onPress={() => navigate("org-manage")}
          style={[
            styles.alertStrip,
            { backgroundColor: theme.accentSoft, borderColor: theme.line },
          ]}
        >
          <AlertTriangle size={16} color={theme.amber} />
          <Text style={{ flex: 1, fontSize: 12.5, color: theme.ink, lineHeight: 18 }}>
            <Text style={{ fontWeight: "700" }}>Atención operativa: </Text>
            {pendingRegistrationsCount} inscripción(es) por aprobar y {openIncidentsCount} incidente(s) en seguimiento.
          </Text>
          <ChevronRight size={15} color={theme.amber} />
        </Pressable>
      )}

      {/* Quick Actions */}
      <View style={{ gap: 8 }}>
        <SectionTitle title="Acciones rápidas" />
        <View style={styles.quickRow}>
          {[
            { label: "Eventos", icon: CalendarPlus, target: "org-events" as const },
            { label: "Clubes", icon: Users, target: "organizer-roster" as const },
            { label: "Evaluar", icon: Sparkles, target: "organizer-eval" as const },
            { label: "Alertas", icon: Megaphone, target: "organizer-content" as const },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.label}
                onPress={() => navigate(item.target)}
                style={[
                  styles.quickTile,
                  { backgroundColor: theme.surface, borderColor: theme.line },
                ]}
              >
                <Icon size={17} color={theme.secondary} />
                <Text style={{ fontSize: 11.5, fontWeight: "600", color: theme.ink }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Live & Upcoming Events */}
      <View style={{ gap: 8 }}>
        <SectionTitle
          title="Actividades en curso y próximas"
          action="Gestionar"
          onAction={() => navigate("org-events")}
        />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
          {[...liveActivities, ...nextActivities].slice(0, 3).map((act, idx, arr) => (
            <View
              key={act.id}
              style={[
                styles.eventRow,
                idx < arr.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.line,
                  paddingBottom: 10,
                },
              ]}
            >
              <View
                style={[
                  styles.dot,
                  { backgroundColor: act.status === "now" ? theme.accent : theme.secondary },
                ]}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13.5, fontWeight: "600", color: theme.ink }} numberOfLines={1}>
                  {act.title}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}>
                  <CalendarClock size={11} color={theme.muted} />
                  <Text style={{ fontSize: 11.5, color: theme.muted }}>
                    {act.time} · {act.place}
                  </Text>
                </View>
              </View>
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: "700",
                  color: act.status === "now" ? theme.amber : theme.secondary,
                }}
              >
                {act.status === "now" ? "EN VIVO" : "PRÓXIMA"}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Summary & Recent Results */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
            <BarChart3 size={16} color={theme.secondary} />
            <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
              Indicadores del camporee
            </Text>
          </View>
          <Pressable onPress={() => navigate("ranking")}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.secondary }}>Ver ranking</Text>
          </Pressable>
        </View>

        {campLive ? (
          <ProgressBar value={attendancePct} label={`Asistencia general · día ${camporeePhase.day}`} />
        ) : (
          <Text style={{ fontSize: 12.5, color: theme.muted, lineHeight: 18 }}>
            La asistencia y los puntos empiezan a contar cuando el camporee esté en curso.
          </Text>
        )}

        <View style={[styles.summaryFooter, { borderTopColor: theme.line }]}>
          <View style={styles.summaryChip}>
            <Trophy size={13} color={theme.amber} />
            <Text style={{ fontSize: 12, color: theme.ink, fontWeight: "600" }}>
              {campLive || camporeePhase.phase === "finished"
                ? topClub
                  ? `Líder: ${topClub.name} (${topClub.score} pts)`
                  : "Sin clubes inscritos"
                : `${participatingClubIds.length} clubes inscritos`}
            </Text>
          </View>
          <View style={styles.summaryChip}>
            <Award size={13} color={theme.secondary} />
            <Text style={{ fontSize: 12, color: theme.muted }}>
              {activeSpecsCount} especialidades activas
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 16, paddingBottom: 32 },
  headRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  eyebrowRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  eyebrow: { fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  title: { fontSize: 22, fontWeight: "700", letterSpacing: -0.4, marginTop: 2 },
  subtitle: { fontSize: 12.5, marginTop: 2 },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  kpiCard: { width: "48.3%", borderRadius: 14, borderWidth: 1, padding: 13 },
  kpiLabel: { fontSize: 9.5, fontWeight: "700", letterSpacing: 0.7 },
  kpiVal: { fontSize: 21, fontWeight: "700", marginTop: 3 },
  kpiMeta: { fontSize: 11.5, marginTop: 2 },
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
  scanEyebrow: { color: "#EFC43B", fontSize: 9.5, fontWeight: "700", letterSpacing: 1 },
  scanTitle: { color: "#F7F8F5", fontSize: 15.5, fontWeight: "700", marginTop: 2 },
  scanSub: { color: "rgba(247,248,245,0.72)", fontSize: 12 },
  alertStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  quickRow: { flexDirection: "row", gap: 8 },
  quickTile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: "center",
    gap: 6,
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 15 },
  eventRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  summaryFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    gap: 6,
  },
  summaryChip: { flexDirection: "row", alignItems: "center", gap: 6 },
});
