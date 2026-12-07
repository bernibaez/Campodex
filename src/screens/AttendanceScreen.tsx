import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { BadgeCheck, CheckCircle2, Clock, QrCode, XCircle } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { agendaDays } from "../data/mockData";
import {
  Button,
  Chip,
  PageHeader,
  ProgressBar,
  ProgressRing,
  SectionTitle,
} from "../components/ui";

type Filter = "Todas" | "Completadas" | "Pendientes" | "Ausencias";

export function AttendanceScreen() {
  const {
    theme,
    attendanceActivities,
    attendedCount,
    totalTrackedAttendance,
    navigate,
    setRole,
    camporeePhase,
  } = useAppState();
  const [filter, setFilter] = useState<Filter>("Todas");

  const pendingCount = attendanceActivities.filter((a) => a.attendanceStatus === "pending").length;
  const absentCount = attendanceActivities.filter((a) => a.attendanceStatus === "absent").length;
  const pct = Math.round((attendedCount / Math.max(1, totalTrackedAttendance)) * 100);

  const filtered = useMemo(
    () =>
      attendanceActivities.filter((a) => {
        if (filter === "Completadas") return a.attendanceStatus === "attended";
        if (filter === "Pendientes") return a.attendanceStatus === "pending";
        if (filter === "Ausencias") return a.attendanceStatus === "absent";
        return true;
      }),
    [attendanceActivities, filter],
  );

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Asistencia"
        subtitle="Historial personal sincronizado"
        back
      />

      <View
        style={[
          styles.heroCard,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        <ProgressRing
          value={attendedCount}
          max={totalTrackedAttendance}
          size={76}
          strokeWidth={6}
          label={`${pct}%`}
          sublabel="TOTAL"
        />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: "700", color: theme.ink }}>
            {attendedCount} de {totalTrackedAttendance} actividades
          </Text>
          <Text style={{ fontSize: 12, color: theme.muted, marginTop: 3, lineHeight: 17 }}>
            {attendedCount >= 9
              ? "Alcanzaste tu meta del camporee."
              : "Al validar tu QR en modo Organizador, tu progreso sube al instante."}
          </Text>
          <View style={[styles.pill, { backgroundColor: theme.secondarySoft }]}>
            <BadgeCheck size={12} color={theme.secondary} />
            <Text style={{ fontSize: 10.5, fontWeight: "700", color: theme.secondary }}>
              Sin duplicados
            </Text>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.statsStrip,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        {[
          { val: attendedCount, lbl: "Completadas", color: theme.secondary },
          { val: pendingCount, lbl: "Pendientes", color: theme.amber },
          { val: absentCount, lbl: "Ausencias", color: theme.danger },
        ].map((m, idx) => (
          <React.Fragment key={m.lbl}>
            {idx > 0 && <View style={[styles.statDivider, { backgroundColor: theme.line }]} />}
            <View style={styles.statBox}>
              <Text style={{ fontSize: 19, fontWeight: "700", color: m.color }}>{m.val}</Text>
              <Text style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>{m.lbl}</Text>
            </View>
          </React.Fragment>
        ))}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 },
        ]}
      >
        <SectionTitle title="Progreso por jornada" />
        {camporeePhase.phase === "live" || camporeePhase.phase === "finished" ? (
          agendaDays.map((d, idx) => {
            const ofDay = attendanceActivities.filter((a) => a.dayId === d.id);
            const done = ofDay.filter((a) => a.attendanceStatus === "attended").length;
            const isToday = camporeePhase.phase === "live" && camporeePhase.day === idx + 1;
            return (
              <ProgressBar
                key={d.id}
                value={ofDay.length ? Math.round((done / ofDay.length) * 100) : 0}
                label={`${d.fullLabel.split(" · ")[0]} · Día ${idx + 1}${isToday ? " (en curso)" : ""}`}
              />
            );
          })
        ) : (
          <Text style={{ fontSize: 12.5, color: theme.muted, lineHeight: 18 }}>
            El camporee todavía no empieza: tu asistencia se registra cuando escanean tu QR en cada actividad.
          </Text>
        )}
      </View>

      <View style={styles.demoCard}>
        <Text style={{ color: "#EFC43B", fontSize: 10, fontWeight: "700", letterSpacing: 1 }}>
          FLUJO DEMOSTRATIVO
        </Text>
        <Text style={{ color: "rgba(247,248,245,0.82)", fontSize: 12.5, marginTop: 4, lineHeight: 18 }}>
          Escanea la credencial de Daniel Martínez en modo Organizador para actualizar este historial.
        </Text>
        <Button
          size="sm"
          variant="accent"
          style={{ marginTop: 12, alignSelf: "flex-start" }}
          onPress={() => {
            setRole("organizer");
            navigate("scanner");
          }}
        >
          <QrCode size={14} color="#102C36" />
          <Text style={{ color: "#102C36", fontWeight: "700", fontSize: 12.5 }}>
            Ir al escáner QR
          </Text>
        </Button>
      </View>

      <SectionTitle title="Historial" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {(["Todas", "Completadas", "Pendientes", "Ausencias"] as Filter[]).map((f) => (
          <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>

      <View style={{ gap: 8 }}>
        {filtered.map((item) => (
          <View
            key={item.id}
            style={[
              styles.row,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <View
              style={[
                styles.rowIcon,
                {
                  backgroundColor:
                    item.attendanceStatus === "attended"
                      ? theme.secondarySoft
                      : item.attendanceStatus === "absent"
                        ? theme.dangerSoft
                        : theme.bg,
                },
              ]}
            >
              {item.attendanceStatus === "attended" ? (
                <CheckCircle2 size={16} color={theme.secondary} />
              ) : item.attendanceStatus === "absent" ? (
                <XCircle size={16} color={theme.danger} />
              ) : (
                <Clock size={16} color={theme.muted} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: "600", color: theme.ink }} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={{ fontSize: 12, color: theme.muted, marginTop: 1 }}>
                {item.dayLabel} · {item.time} · {item.place}
              </Text>
            </View>
            <Text
              style={{
                fontSize: 11,
                fontWeight: "600",
                color:
                  item.attendanceStatus === "attended"
                    ? theme.secondary
                    : item.attendanceStatus === "absent"
                      ? theme.danger
                      : theme.muted,
              }}
            >
              {item.attendanceStatus === "attended"
                ? item.attendedAt || "Registrada"
                : item.attendanceStatus === "absent"
                  ? "Ausente"
                  : "Pendiente"}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  heroCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 16,
    borderWidth: 1,
    padding: 15,
  },
  pill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 8,
  },
  statsStrip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
  },
  statBox: { flex: 1, alignItems: "center" },
  statDivider: { width: StyleSheet.hairlineWidth, height: 26 },
  card: { borderRadius: 16, borderWidth: 1, padding: 15 },
  demoCard: { backgroundColor: "#102C36", borderRadius: 16, padding: 16 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
});
