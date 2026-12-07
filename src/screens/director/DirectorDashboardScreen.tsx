import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  AlertCircle,
  Award,
  Bell,
  CalendarClock,
  Camera,
  ChevronRight,
  ClipboardList,
  QrCode,
  ShieldCheck,
  TentTree,
  Trophy,
  UserPlus,
  Users,
  Utensils,
} from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { useCurrentClub } from "../../hooks/useCurrentClub";
import { ProgressBar, SectionTitle } from "../../components/ui";
import { usePendingRequestCount } from "./ClubRequestsScreen";
import { phaseLabel } from "../../services/camporeePhase";

export function DirectorDashboardScreen() {
  const {
    theme,
    user,
    camporee,
    navigate,
    openOnMap,
    activities,
    specialties,
    masterGuideRequirements,
    roleNotifications,
    camporeePhase,
    participatingClubIds,
  } = useAppState();
  const { club, rank, ranked, members, campSite, registrations } = useCurrentClub();

  const pendingMembersCount = members.filter((m) => m.registrationStatus === "pending").length;
  const pendingRequests = usePendingRequestCount();
  const presentCount = members.filter((m) => m.checkedIn).length;
  const clubAttendancePct = Math.round((presentCount / Math.max(1, members.length)) * 100);
  const pendingMgEvidence = masterGuideRequirements.filter((r) => r.status === "submitted").length;
  const activeSpecs = specialties.filter((s) => s.enrolled).length;
  const nextActivities = activities
    .filter((a) => a.status !== "completed" && !a.cancelled)
    .slice(0, 2);
  const organizerAlerts = roleNotifications.filter((n) => !n.read).slice(0, 2);
  // Ranking y puntos son del camporee: solo existen si el club participa y el camporee empezó.
  const participating = participatingClubIds.includes(user.clubId);
  const scoresOpen = participating && (camporeePhase.phase === "live" || camporeePhase.phase === "finished");
  const campStatus = !participating
    ? camporeePhase.phase === "none"
      ? "Sin camporee anunciado"
      : "Tu club no está inscrito"
    : phaseLabel(camporeePhase);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Club Emblem & Director Header */}
      <View style={styles.clubHero}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <ShieldCheck size={12} color="#EFC43B" />
              <Text style={styles.heroEyebrow}>
                DIRECTOR DE CLUB · {campSite?.parcelCode || "B-14"}
              </Text>
            </View>
            <Text style={styles.heroClubName}>{club.name}</Text>
            <Text style={styles.heroSub}>
              Dir. {user.fullName} · {camporee.name}
            </Text>
          </View>
          <View style={styles.emblem}>
            <Users size={20} color="#EFC43B" />
          </View>
        </View>

        <View style={styles.heroMetrics}>
          <View style={styles.metricCell}>
            <Text style={styles.metricVal}>{club.memberCount}</Text>
            <Text style={styles.metricLbl}>Miembros</Text>
          </View>
          <Pressable style={styles.metricCell} disabled={!scoresOpen} onPress={() => navigate("ranking")}>
            <Text style={styles.metricVal}>{scoresOpen && rank ? `${rank}.º` : "—"}</Text>
            <Text style={styles.metricLbl}>Ranking camporee</Text>
          </Pressable>
          <Pressable style={styles.metricCell} disabled={!scoresOpen} onPress={() => navigate("ranking")}>
            <Text style={[styles.metricVal, { color: "#EFC43B" }]}>{scoresOpen ? (ranked?.score ?? 0) : "—"}</Text>
            <Text style={styles.metricLbl}>Puntos camporee</Text>
          </Pressable>
        </View>
      </View>

      {/* Todo lo del camporee junto: inscritos, ranking, menú y parcela */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <TentTree size={17} color={theme.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "800", color: theme.ink }} numberOfLines={1}>
              {camporee.name}
            </Text>
            <Text style={{ fontSize: 11.5, color: theme.muted }} numberOfLines={2}>
              {campStatus}
              {!scoresOpen && participating ? " · el ranking empieza con el camporee" : ""}
            </Text>
          </View>
        </View>
        <View style={styles.quickGrid}>
          {[
            { label: "Inscritos", icon: ClipboardList, onPress: () => navigate("camporee-roster") },
            { label: "Ranking", icon: Trophy, onPress: () => navigate("ranking") },
            { label: "Menú club", icon: Utensils, onPress: () => navigate("food") },
            { label: "Parcela", icon: Camera, onPress: () => openOnMap(campSite?.id || "clubs") },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.label}
                onPress={item.onPress}
                style={[styles.campTile, { backgroundColor: theme.bg, borderColor: theme.line }]}
              >
                <Icon size={16} color={theme.secondary} />
                <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: "600", color: theme.ink }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Clean Operational Indicators */}
      <View style={styles.kpiRow}>
        <Pressable
          onPress={() => navigate("director-manage")}
          style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.line }]}
        >
          <Text style={[styles.kpiLabel, { color: theme.muted }]}>INSCRIPCIONES</Text>
          <Text
            style={[
              styles.kpiVal,
              { color: pendingMembersCount > 0 ? theme.amber : theme.secondary },
            ]}
          >
            {club.presentCount}/{club.memberCount}
          </Text>
          <Text style={{ fontSize: 11.5, color: theme.muted, marginTop: 2 }}>
            {pendingMembersCount} pendientes · {registrations.length} envíos
          </Text>
        </Pressable>

        <Pressable
          onPress={() => navigate("director-club")}
          style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.line }]}
        >
          <Text style={[styles.kpiLabel, { color: theme.muted }]}>ASISTENCIA CLUB</Text>
          <Text style={[styles.kpiVal, { color: theme.ink }]}>{clubAttendancePct}%</Text>
          <Text style={{ fontSize: 11.5, color: theme.secondary, marginTop: 2 }}>
            {presentCount} de {members.length} en muestra
          </Text>
        </Pressable>
      </View>

      {/* Solicitudes de ingreso al club (con evidencia de clase) */}
      <Pressable
        onPress={() => navigate("club-requests")}
        style={[
          styles.requestsCard,
          {
            backgroundColor: pendingRequests > 0 ? theme.amberSoft : theme.surface,
            borderColor: pendingRequests > 0 ? theme.amber : theme.line,
          },
        ]}
      >
        <UserPlus size={20} color={pendingRequests > 0 ? theme.amber : theme.secondary} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.ink, fontWeight: "800", fontSize: 14 }}>Solicitudes de ingreso</Text>
          <Text style={{ color: theme.muted, fontSize: 12 }}>
            {pendingRequests > 0
              ? `${pendingRequests} por revisar · aprueba su evidencia para activar su QR`
              : "Nadie esperando · ver miembros activos e inactivos"}
          </Text>
        </View>
        {pendingRequests > 0 && (
          <View style={[styles.requestsBadge, { backgroundColor: theme.amber }]}>
            <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 12 }}>{pendingRequests}</Text>
          </View>
        )}
        <ChevronRight size={18} color={theme.muted} />
      </Pressable>

      {/* Quick Actions */}
      <View style={{ gap: 8 }}>
        <SectionTitle title="Acciones rápidas" />
        <View style={styles.quickGrid}>
          {[
            { label: "Asistencia", icon: QrCode, onPress: () => navigate("scanner") },
            { label: "Especialidades", icon: Award, onPress: () => navigate("honor-award") },
            { label: "Gestión", icon: UserPlus, onPress: () => navigate("director-manage") },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.label}
                onPress={item.onPress}
                style={[
                  styles.quickTile,
                  { backgroundColor: theme.surface, borderColor: theme.line },
                ]}
              >
                <Icon size={17} color={theme.secondary} />
                <Text
                  numberOfLines={2}
                  style={{ fontSize: 11, fontWeight: "600", color: theme.ink, textAlign: "center", lineHeight: 14 }}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Pending Master Guide / Formation Alert */}
      {pendingMgEvidence > 0 && (
        <Pressable
          onPress={() => navigate("director-club")}
          style={[
            styles.alertStrip,
            { backgroundColor: theme.accentSoft, borderColor: theme.line },
          ]}
        >
          <Award size={16} color={theme.amber} />
          <Text style={{ flex: 1, fontSize: 12.5, color: theme.ink }}>
            <Text style={{ fontWeight: "700" }}>{pendingMgEvidence} evidencia(s) </Text>
            de Carpeta Guía Mayor esperando tu revisión y firma.
          </Text>
          <ChevronRight size={15} color={theme.amber} />
        </Pressable>
      )}

      {/* Organizer Alerts */}
      {organizerAlerts.length > 0 && (
        <View style={{ gap: 8 }}>
          <SectionTitle
            title="Alertas del organizador"
            action="Ver todas"
            onAction={() => navigate("notifications")}
          />
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
            {organizerAlerts.map((n, idx) => (
              <Pressable
                key={n.id}
                onPress={() => navigate(n.targetScreen || "notifications")}
                style={[
                  styles.alertRow,
                  idx < organizerAlerts.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: theme.line,
                    paddingBottom: 10,
                  },
                ]}
              >
                <Bell size={14} color={n.important ? theme.amber : theme.secondary} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: theme.ink }} numberOfLines={1}>
                    {n.title}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.muted }} numberOfLines={1}>
                    {n.body}
                  </Text>
                </View>
                <ChevronRight size={14} color={theme.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Next Activities */}
      <View style={{ gap: 8 }}>
        <SectionTitle
          title="Próximas actividades"
          action="Agenda"
          onAction={() => navigate("agenda")}
        />
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
          {nextActivities.map((act, idx) => (
            <View
              key={act.id}
              style={[
                styles.alertRow,
                idx < nextActivities.length - 1 && {
                  borderBottomWidth: StyleSheet.hairlineWidth,
                  borderBottomColor: theme.line,
                  paddingBottom: 10,
                },
              ]}
            >
              <CalendarClock size={14} color={theme.secondary} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13.5, fontWeight: "600", color: theme.ink }}>
                  {act.title}
                </Text>
                <Text style={{ fontSize: 11.5, color: theme.muted }}>
                  {act.time} · {act.place}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* Formation Progress Summary */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Trophy size={15} color={theme.amber} />
            <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>
              Progreso formativo del club
            </Text>
          </View>
          <Pressable onPress={() => navigate("specialties")}>
            <Text style={{ fontSize: 11.5, color: theme.secondary, fontWeight: "700" }}>
              {activeSpecs} especialidades · Inscribirse →
            </Text>
          </Pressable>
        </View>
        <ProgressBar value={clubAttendancePct} label="Asistencia general del club" />
        <ProgressBar value={78} label="Cumplimiento de carpeta Guía Mayor" />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <AlertCircle size={12} color={theme.muted} />
          <Text style={{ fontSize: 11.5, color: theme.muted }}>
            Alcance administrativo exclusivo para el club {club.name}.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  campTile: {
    flexGrow: 1,
    flexBasis: "22%",
    minHeight: 58,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 2,
  },
  requestsCard: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 18, padding: 14 },
  requestsBadge: { minWidth: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 },
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 15, paddingBottom: 32 },
  clubHero: { backgroundColor: "#102C36", borderRadius: 18, padding: 18 },
  heroEyebrow: { color: "#EFC43B", fontSize: 9.5, fontWeight: "700", letterSpacing: 1 },
  heroClubName: { color: "#F7F8F5", fontSize: 22, fontWeight: "700", marginTop: 4 },
  heroSub: { color: "rgba(247,248,245,0.72)", fontSize: 12, marginTop: 2 },
  emblem: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "rgba(239,196,59,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroMetrics: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(247,248,245,0.14)",
    marginTop: 14,
    paddingTop: 12,
  },
  metricCell: { flex: 1, alignItems: "center" },
  metricVal: { color: "#F7F8F5", fontSize: 18, fontWeight: "700" },
  metricLbl: { color: "rgba(247,248,245,0.65)", fontSize: 10.5 },
  kpiRow: { flexDirection: "row", gap: 10 },
  kpiCard: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 13 },
  kpiLabel: { fontSize: 9.5, fontWeight: "700", letterSpacing: 0.7 },
  kpiVal: { fontSize: 20, fontWeight: "700", marginTop: 3 },
  // 3 columnas que bajan de línea: en celulares angostos los textos no se montan.
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  quickTile: {
    flexGrow: 1,
    flexBasis: "30%",
    minHeight: 72,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 2,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  alertStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  card: { borderRadius: 16, borderWidth: 1, padding: 14 },
  alertRow: { flexDirection: "row", alignItems: "center", gap: 10 },
});
