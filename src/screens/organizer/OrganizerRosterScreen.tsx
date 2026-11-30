import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CheckCircle2, TentTree, UserCheck } from "lucide-react-native";
import { clubsCatalog } from "../../data";
import { useAppState } from "../../state/AppState";
import { Button, PageHeader, SearchInput } from "../../components/ui";

export function OrganizerRosterScreen() {
  const { theme, roster, validateAttendanceForParticipant, notify } = useAppState();
  const [tab, setTab] = useState<"participants" | "clubs">("participants");
  const [query, setQuery] = useState("");

  const filteredP = roster.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.code.toLowerCase().includes(query.toLowerCase()) ||
      p.club.toLowerCase().includes(query.toLowerCase()),
  );
  const filteredC = clubsCatalog.filter(
    (c) =>
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.director.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Participantes y clubes"
        subtitle="Directorio operativo de Firmes en la Fe 2027"
        back
      />

      <View style={[styles.seg, { backgroundColor: theme.surface2 }]}>
        {(
          [
            ["participants", `Participantes (${roster.length})`],
            ["clubs", `Clubes (${clubsCatalog.length})`],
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

      <SearchInput
        value={query}
        onChangeText={setQuery}
        placeholder={tab === "participants" ? "Buscar participante o código" : "Buscar club o director"}
      />

      {tab === "participants"
        ? filteredP.map((p) => (
            <View
              key={p.id}
              style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>{p.name}</Text>
                <Text style={{ fontSize: 12, color: theme.muted }}>
                  {p.code} · {p.club}
                </Text>
              </View>
              {p.checkedIn ? (
                <View style={[styles.pill, { backgroundColor: theme.secondarySoft }]}>
                  <CheckCircle2 size={12} color={theme.secondary} />
                  <Text style={{ fontSize: 11, fontWeight: "700", color: theme.secondary }}>
                    {p.checkedInAt || "Presente"}
                  </Text>
                </View>
              ) : (
                <Button
                  size="sm"
                  onPress={() => {
                    const res = validateAttendanceForParticipant(p.code);
                    if (res.status === "success") notify(`Validado: ${p.name}`);
                  }}
                >
                  <UserCheck size={14} color={theme.primaryInk} />
                  <Text style={{ color: theme.primaryInk, fontWeight: "600", fontSize: 12 }}>
                    Validar
                  </Text>
                </Button>
              )}
            </View>
          ))
        : filteredC.map((club) => (
            <View
              key={club.id}
              style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <TentTree size={19} color={theme.natural} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>{club.name}</Text>
                <Text style={{ fontSize: 12, color: theme.muted }}>
                  Dir. {club.director} · {club.presentCount}/{club.memberCount} presentes
                </Text>
              </View>
            </View>
          ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 12, paddingBottom: 32 },
  seg: { flexDirection: "row", padding: 3, borderRadius: 12 },
  segBtn: { flex: 1, minHeight: 36, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
});
