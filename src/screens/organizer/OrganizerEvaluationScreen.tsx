import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CheckCircle2, Sparkles } from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { Button, PageHeader } from "../../components/ui";

export function OrganizerEvaluationScreen() {
  const {
    theme,
    rankedClubs,
    recordClubEvaluation,
    specialties,
    validateSpecialtyByOrganizer,
    navigate,
  } = useAppState();
  const [tab, setTab] = useState<"competitions" | "specialties">("competitions");
  const [clubId, setClubId] = useState("cl-leones");
  const [score, setScore] = useState(96);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Evaluaciones y validación"
        subtitle="Califica clubes y aprueba especialidades en vivo"
        back
      />

      <View style={[styles.seg, { backgroundColor: theme.surface2 }]}>
        {(
          [
            ["competitions", "Competencias"],
            ["specialties", "Especialidades"],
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

      {tab === "competitions" ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>Selecciona club</Text>
          <View style={{ gap: 8 }}>
            {rankedClubs.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setClubId(c.id)}
                style={[
                  styles.optRow,
                  {
                    backgroundColor: clubId === c.id ? theme.secondarySoft : theme.bg,
                    borderColor: clubId === c.id ? theme.secondary : theme.line,
                  },
                ]}
              >
                <Text style={{ fontWeight: "600", color: theme.ink }}>
                  {c.name}
                </Text>
                <Text style={{ fontWeight: "700", color: theme.secondary }}>
                  {c.score} pts
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink, marginTop: 6 }}>
            Puntuación de evaluación: {score} / 100
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {[88, 92, 96, 100].map((v) => (
              <Button
                key={v}
                size="sm"
                variant={score === v ? "primary" : "secondary"}
                style={{ flex: 1 }}
                onPress={() => setScore(v)}
              >
                {String(v)}
              </Button>
            ))}
          </View>

          <Button
            fullWidth
            onPress={() =>
              recordClubEvaluation(clubId, {
                competition: "Nudos y pionerismo",
                totalScore: score,
                maxScore: 100,
                penalty: 0,
                evaluator: "Panel de Jueces Oficiales",
                medal: score >= 94 ? "Oro" : score >= 88 ? "Plata" : "Bronce",
                criteria: [
                  { label: "Ejecución técnica", score: Math.round(score * 0.4), max: 40 },
                  { label: "Trabajo en equipo", score: Math.round(score * 0.3), max: 30 },
                  { label: "Disciplina y espíritu", score: score - Math.round(score * 0.7), max: 30 },
                ],
              })
            }
          >
            <Sparkles size={15} color={theme.primaryInk} />
            <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>
              Registrar y actualizar ranking
            </Text>
          </Button>
          <Button fullWidth variant="secondary" onPress={() => navigate("ranking")}>
            Ver ranking actualizado
          </Button>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {specialties
            .filter((s) => s.enrolled)
            .map((sp) => {
              const validated = sp.validationStatus === "validated";
              return (
                <View
                  key={sp.id}
                  style={[styles.specRow, { backgroundColor: theme.surface, borderColor: theme.line }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: "800", color: theme.natural }}>
                      {sp.category.toUpperCase()}
                    </Text>
                    <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                      {sp.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: theme.muted }}>Daniel Martínez</Text>
                  </View>
                  {validated ? (
                    <View style={[styles.donePill, { backgroundColor: theme.accentSoft }]}>
                      <CheckCircle2 size={12} color={theme.amber} />
                      <Text style={{ fontSize: 11, fontWeight: "700", color: theme.amber }}>
                        Validada
                      </Text>
                    </View>
                  ) : (
                    <Button size="sm" onPress={() => validateSpecialtyByOrganizer(sp.id)}>
                      Validar
                    </Button>
                  )}
                </View>
              );
            })}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 14, paddingBottom: 32 },
  seg: { flexDirection: "row", padding: 4, borderRadius: 14 },
  segBtn: { flex: 1, minHeight: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  optRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  specRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  donePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
});
