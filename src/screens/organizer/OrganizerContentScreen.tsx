import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { useAppState } from "../../state/AppState";
import { Button, PageHeader } from "../../components/ui";

export function OrganizerContentScreen() {
  const { theme, updateActivitySchedule, publishOfficialPost, sendOrganizerAlert } = useAppState();
  const [tab, setTab] = useState<"events" | "posts" | "alerts">("events");

  const [newTime, setNewTime] = useState("11:30");
  const [schedNote, setSchedNote] = useState("Ajuste logístico para facilitar traslado.");

  const [postTitle, setPostTitle] = useState("");
  const [postBody, setPostBody] = useState("");

  const [alertTitle, setAlertTitle] = useState("");
  const [alertBody, setAlertBody] = useState("");
  const [important, setImportant] = useState(true);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Eventos y comunicaciones"
        subtitle="Cambios reflejados al instante en participantes"
        back
      />

      <View style={[styles.seg, { backgroundColor: theme.surface2 }]}>
        {(
          [
            ["events", "Eventos"],
            ["posts", "Noticias"],
            ["alerts", "Alertas"],
          ] as const
        ).map(([k, lbl]) => (
          <Pressable
            key={k}
            onPress={() => setTab(k)}
            style={[styles.segBtn, tab === k && { backgroundColor: theme.surface }]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: tab === k ? theme.ink : theme.muted }}>
              {lbl}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === "events" && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={{ fontSize: 16, fontWeight: "800", color: theme.ink }}>
            Reprogramar: Especialidad Primeros Auxilios
          </Text>
          <TextInput
            value={newTime}
            onChangeText={setNewTime}
            placeholder="Nuevo horario (ej. 11:30)"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.surface2, borderColor: theme.line, color: theme.ink }]}
          />
          <TextInput
            value={schedNote}
            onChangeText={setSchedNote}
            placeholder="Motivo del cambio"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.surface2, borderColor: theme.line, color: theme.ink }]}
          />
          <Button
            fullWidth
            onPress={() => updateActivitySchedule(205, newTime.trim() || "11:30", schedNote.trim())}
          >
            Aplicar cambio y notificar
          </Button>
        </View>
      )}

      {tab === "posts" && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={{ fontSize: 16, fontWeight: "800", color: theme.ink }}>
            Publicar comunicado oficial
          </Text>
          <TextInput
            value={postTitle}
            onChangeText={setPostTitle}
            placeholder="Título del comunicado"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.surface2, borderColor: theme.line, color: theme.ink }]}
          />
          <TextInput
            value={postBody}
            onChangeText={setPostBody}
            multiline
            numberOfLines={3}
            placeholder="Mensaje oficial para todos los clubes..."
            placeholderTextColor={theme.muted}
            style={[styles.textArea, { backgroundColor: theme.surface2, borderColor: theme.line, color: theme.ink }]}
          />
          <Button
            fullWidth
            onPress={() => {
              if (!postTitle.trim() || !postBody.trim()) return;
              publishOfficialPost({
                type: "Comunicado",
                official: true,
                featured: true,
                association: "Central Dominicana",
                camporee: "Firmes en la Fe 2027",
                author: "Dirección de Operaciones",
                authorRole: "Organización Oficial",
                title: postTitle.trim(),
                body: postBody.trim(),
              });
              setPostTitle("");
              setPostBody("");
            }}
          >
            Publicar en Inicio y Comunidad
          </Button>
        </View>
      )}

      {tab === "alerts" && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={{ fontSize: 16, fontWeight: "800", color: theme.ink }}>
            Enviar alerta a participantes
          </Text>
          <TextInput
            value={alertTitle}
            onChangeText={setAlertTitle}
            placeholder="Título de la alerta"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.surface2, borderColor: theme.line, color: theme.ink }]}
          />
          <TextInput
            value={alertBody}
            onChangeText={setAlertBody}
            multiline
            numberOfLines={3}
            placeholder="Instrucciones preventivas..."
            placeholderTextColor={theme.muted}
            style={[styles.textArea, { backgroundColor: theme.surface2, borderColor: theme.line, color: theme.ink }]}
          />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={{ fontSize: 13, color: theme.ink }}>Alerta prioritaria</Text>
            <Switch value={important} onValueChange={setImportant} />
          </View>
          <Button
            fullWidth
            onPress={() => {
              if (!alertTitle.trim() || !alertBody.trim()) return;
              sendOrganizerAlert(alertTitle.trim(), alertBody.trim(), important);
              setAlertTitle("");
              setAlertBody("");
            }}
          >
            Difundir alerta demostrativa
          </Button>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  seg: { flexDirection: "row", padding: 3, borderRadius: 12 },
  segBtn: { flex: 1, minHeight: 36, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 14, borderWidth: 1, padding: 15, gap: 12 },
  input: { minHeight: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13.5 },
  textArea: { minHeight: 84, borderRadius: 12, borderWidth: 1, padding: 12, fontSize: 13, textAlignVertical: "top" },
});
