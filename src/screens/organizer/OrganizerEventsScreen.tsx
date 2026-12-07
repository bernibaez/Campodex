import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { CalendarClock, Clock, MapPin, Plus, XCircle } from "lucide-react-native";
import { agendaDays } from "../../data";
import { useAppState } from "../../state/AppState";
import { currentDayId } from "../../services/camporeePhase";
import type { Activity, ActivityCategory } from "../../types";
import { BottomSheet } from "../../components/BottomSheet";
import { Button, Chip, PageHeader } from "../../components/ui";

const CATS: ActivityCategory[] = [
  "Espiritual",
  "Competencias",
  "Especialidades",
  "Deportivo",
  "Recreación",
  "Formación",
];

export function OrganizerEventsScreen() {
  const { theme, activities, createActivity, updateActivitySchedule, cancelActivity, camporeePhase } =
    useAppState();

  const [selectedDay, setSelectedDay] = useState(() => currentDayId(camporeePhase));
  const [createOpen, setCreateOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);

  // Create form
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("15:00");
  const [endTime, setEndTime] = useState("16:15");
  const [place, setPlace] = useState("Plataforma principal");
  const [leader, setLeader] = useState("Equipo de Programación");
  const [category, setCategory] = useState<ActivityCategory>("Formación");
  const [capacity, setCapacity] = useState("400");

  // Edit/Reschedule form
  const [editTime, setEditTime] = useState("");
  const [editNote, setEditNote] = useState("");

  const dayActivities = useMemo(
    () => activities.filter((a) => a.dayId === selectedDay),
    [activities, selectedDay],
  );

  const handleCreate = () => {
    if (!title.trim()) return;
    const dayMeta = agendaDays.find((d) => d.id === selectedDay) || agendaDays[1];
    createActivity({
      dayId: selectedDay,
      dayLabel: dayMeta.fullLabel.split(" · ")[0],
      time: time.trim() || "15:00",
      endTime: endTime.trim() || "16:15",
      title: title.trim(),
      description: `Actividad oficial organizada para ${dayMeta.fullLabel.split(" · ")[0]}.`,
      category,
      place: place.trim() || "Plataforma principal",
      locationId: "platform",
      leader: leader.trim() || "Comité Organizador",
      capacity: Number(capacity) || 300,
      requirements: ["Credencial digital CampID"],
      materials: ["Uniforme correspondiente"],
    });
    setTitle("");
    setCreateOpen(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Eventos y agenda"
        subtitle="Crea, reprograma y notifica en tiempo real"
        action={
          <Button size="sm" onPress={() => setCreateOpen(true)}>
            <Plus size={14} color={theme.primaryInk} />
            <Text style={{ color: theme.primaryInk, fontWeight: "600", fontSize: 12 }}>Nuevo</Text>
          </Button>
        }
      />

      {/* Day selector */}
      <View style={styles.daysRow}>
        {agendaDays.map((d) => {
          const active = d.id === selectedDay;
          return (
            <Pressable
              key={d.id}
              onPress={() => setSelectedDay(d.id)}
              style={[
                styles.dayPill,
                {
                  backgroundColor: active ? theme.primary : theme.surface,
                  borderColor: active ? theme.primary : theme.line,
                },
              ]}
            >
              <Text style={{ fontSize: 10, fontWeight: "700", color: active ? theme.primaryInk : theme.muted }}>
                {d.shortDay}
              </Text>
              <Text style={{ fontSize: 14.5, fontWeight: "700", color: active ? theme.primaryInk : theme.ink }}>
                {d.date}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Activities list */}
      <View style={{ gap: 10 }}>
        {dayActivities.map((act) => (
          <View
            key={act.id}
            style={[
              styles.card,
              {
                backgroundColor: theme.surface,
                borderColor: act.cancelled ? theme.danger : theme.line,
                opacity: act.cancelled ? 0.65 : 1,
              },
            ]}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary, letterSpacing: 0.7 }}>
                {act.category.toUpperCase()}
                {act.cancelled ? " · CANCELADA" : act.scheduleChanged ? " · ACTUALIZADA" : ""}
              </Text>
              <Text style={{ fontSize: 11.5, fontWeight: "700", color: theme.ink }}>
                {act.time} – {act.endTime}
              </Text>
            </View>
            <Text style={{ fontSize: 15, fontWeight: "700", color: theme.ink, marginTop: 4 }}>
              {act.title}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 3 }}>
              <MapPin size={12} color={theme.muted} />
              <Text style={{ fontSize: 12, color: theme.muted }}>
                {act.place} · {act.leader}
              </Text>
            </View>
            {!act.cancelled && (
              <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                <Button
                  size="sm"
                  variant="secondary"
                  style={{ flex: 1 }}
                  onPress={() => {
                    setEditingActivity(act);
                    setEditTime(act.time);
                    setEditNote("Ajuste operativo de horario.");
                  }}
                >
                  <Clock size={13} color={theme.ink} />
                  <Text style={{ color: theme.ink, fontSize: 12, fontWeight: "600" }}>
                    Reprogramar
                  </Text>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onPress={() => cancelActivity(act.id, "Reorganización logística por clima.")}
                >
                  <XCircle size={14} color={theme.danger} />
                  <Text style={{ color: theme.danger, fontSize: 12, fontWeight: "600" }}>
                    Cancelar
                  </Text>
                </Button>
              </View>
            )}
          </View>
        ))}
      </View>

      {/* Create Activity Modal */}
      <BottomSheet
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nueva actividad"
        subtitle="Se notificará automáticamente a directores y acampantes"
      >
        <View style={{ gap: 12 }}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Título del evento"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              value={time}
              onChangeText={setTime}
              placeholder="Inicio (15:00)"
              placeholderTextColor={theme.muted}
              style={[styles.input, { flex: 1, backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
            />
            <TextInput
              value={endTime}
              onChangeText={setEndTime}
              placeholder="Fin (16:15)"
              placeholderTextColor={theme.muted}
              style={[styles.input, { flex: 1, backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
            />
          </View>
          <TextInput
            value={place}
            onChangeText={setPlace}
            placeholder="Ubicación (ej. Plataforma principal)"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
          <TextInput
            value={leader}
            onChangeText={setLeader}
            placeholder="Responsable"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
          <TextInput
            value={capacity}
            onChangeText={setCapacity}
            keyboardType="numeric"
            placeholder="Cupo máximo"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {CATS.map((c) => (
              <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
            ))}
          </ScrollView>
          <Button fullWidth onPress={handleCreate}>
            Publicar actividad
          </Button>
        </View>
      </BottomSheet>

      {/* Reschedule Activity Modal */}
      <BottomSheet
        open={Boolean(editingActivity)}
        onClose={() => setEditingActivity(null)}
        title="Reprogramar actividad"
        subtitle={editingActivity?.title}
      >
        <View style={{ gap: 12 }}>
          <TextInput
            value={editTime}
            onChangeText={setEditTime}
            placeholder="Nuevo horario (ej. 11:30)"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
          <TextInput
            value={editNote}
            onChangeText={setEditNote}
            placeholder="Motivo del cambio"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
          <Button
            fullWidth
            onPress={() => {
              if (!editingActivity) return;
              updateActivitySchedule(editingActivity.id, editTime.trim() || editingActivity.time, editNote);
              setEditingActivity(null);
            }}
          >
            <CalendarClock size={15} color={theme.primaryInk} />
            <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>
              Guardar y notificar cambios
            </Text>
          </Button>
        </View>
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  daysRow: { flexDirection: "row", gap: 8 },
  dayPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    gap: 2,
  },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
});
