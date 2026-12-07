import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { BookOpen, CheckCircle2, Plus, QrCode, Sparkles, Users } from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { Button, PageHeader, SectionTitle } from "../../components/ui";
import { SpecialtyPublisherForm } from "../../components/SpecialtyPublisherForm";
import { phaseLabel } from "../../services/camporeePhase";

export function OrganizerEvaluationScreen() {
  const {
    theme,
    rankedClubs,
    recordClubEvaluation,
    specialties,
    validateSpecialtyByOrganizer,
    validateSpecialtyAttendanceByQr,
    navigate,
    notify,
    camporee,
    camporeePhase,
  } = useAppState();
  const campLive = camporeePhase.phase === "live";
  const [tab, setTab] = useState<"competitions" | "specialties">("competitions");
  // rankedClubs ya trae solo los clubes con la inscripción aprobada en este camporee.
  const [clubId, setClubId] = useState(rankedClubs[0]?.id ?? "");
  const selectedId = rankedClubs.some((c) => c.id === clubId) ? clubId : (rankedClubs[0]?.id ?? "");
  const [score, setScore] = useState(96);
  const [showPublishForm, setShowPublishForm] = useState(false);
  const [qrInput, setQrInput] = useState("");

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

      {tab === "competitions" && !campLive ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={{ fontSize: 14.5, fontWeight: "800", color: theme.ink }}>Las competencias aún no están abiertas</Text>
          <Text style={{ fontSize: 13, color: theme.muted, lineHeight: 19 }}>
            {camporeePhase.phase === "none"
              ? "No hay ningún camporee anunciado. Los puntos solo se dan durante un camporee."
              : camporeePhase.phase === "finished"
                ? `${camporee.name} ya terminó: los resultados quedaron cerrados.`
                : `${camporee.name} (${camporee.datesLabel}) todavía no empieza: ${phaseLabel(camporeePhase).toLowerCase()}. Podrás calificar a los clubes inscritos durante esos días.`}
          </Text>
          <Text style={{ fontSize: 12.5, color: theme.muted }}>
            Clubes inscritos: {rankedClubs.length ? rankedClubs.map((c) => c.name).join(", ") : "ninguno todavía"}
          </Text>
        </View>
      ) : tab === "competitions" && rankedClubs.length === 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={{ fontSize: 14.5, fontWeight: "800", color: theme.ink }}>Ningún club inscrito</Text>
          <Text style={{ fontSize: 13, color: theme.muted, lineHeight: 19 }}>
            Solo compiten los clubes con la inscripción aprobada. Apruébalas en Gestión › Inscripciones.
          </Text>
          <Button fullWidth variant="secondary" onPress={() => navigate("org-manage")}>
            Ver inscripciones
          </Button>
        </View>
      ) : tab === "competitions" ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>Clubes inscritos · Día {camporeePhase.day}</Text>
          <View style={{ gap: 8 }}>
            {rankedClubs.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setClubId(c.id)}
                style={[
                  styles.optRow,
                  {
                    backgroundColor: selectedId === c.id ? theme.secondarySoft : theme.bg,
                    borderColor: selectedId === c.id ? theme.secondary : theme.line,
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
              recordClubEvaluation(selectedId, {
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
        <View style={{ gap: 14 }}>
          {/* Publicador de especialidades para Organizador */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
                <BookOpen size={16} color={theme.secondary} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                    Publicar especialidad
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.muted }}>
                    Disponible para inscripción de acampantes y directores
                  </Text>
                </View>
              </View>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => setShowPublishForm((v) => !v)}
              >
                <Plus size={13} color={theme.ink} />
                <Text style={{ fontSize: 11.5, fontWeight: "600", color: theme.ink }}>
                  {showPublishForm ? "Ocultar" : "Nueva"}
                </Text>
              </Button>
            </View>

            {showPublishForm && (
              <SpecialtyPublisherForm onPublished={() => setShowPublishForm(false)} />
            )}
          </View>

          {/* Validador rápido de asistencia QR para evaluadores */}
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
                <QrCode size={16} color={theme.secondary} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                    Validar asistencia por QR
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.muted }}>
                    Escanea o ingresa el código SP-XXXX del acampante o director
                  </Text>
                </View>
              </View>
              <Button size="sm" variant="secondary" onPress={() => navigate("scanner")}>
                <QrCode size={13} color={theme.ink} />
                <Text style={{ fontSize: 11.5, fontWeight: "600", color: theme.ink }}>Escáner</Text>
              </Button>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput
                value={qrInput}
                onChangeText={setQrInput}
                autoCapitalize="characters"
                placeholder="Ej. SP-FAID-2027"
                placeholderTextColor={theme.muted}
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: theme.line,
                  backgroundColor: theme.bg,
                  color: theme.ink,
                  borderRadius: 11,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  fontSize: 13,
                }}
              />
              <Button
                size="sm"
                onPress={() => {
                  const res = validateSpecialtyAttendanceByQr(qrInput);
                  if (res.status === "success") {
                    setQrInput("");
                  } else if (res.status === "duplicate") {
                    notify(`Asistencia ya validada (${res.qrCode})`);
                  } else if (res.status === "invalid") {
                    notify("Código QR de especialidad no encontrado");
                  }
                }}
              >
                Validar QR
              </Button>
            </View>
          </View>

          {/* Catálogo publicado */}
          <SectionTitle
            title="Especialidades publicadas"
            action={`${specialties.length} activas`}
            onAction={() => navigate("specialties")}
          />
          <View style={{ gap: 10 }}>
            {specialties.map((sp) => {
              const validated = sp.validationStatus === "validated";
              const qrValidated = Boolean(sp.enrollment?.attendanceValidated);
              const enrolledCount = Math.max(0, sp.totalSpots - sp.spotsAvailable);
              return (
                <View
                  key={sp.id}
                  style={[styles.specRow, { backgroundColor: theme.surface, borderColor: theme.line }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 10, fontWeight: "800", color: theme.natural }}>
                      {sp.category.toUpperCase()} · {sp.difficulty.toUpperCase()}
                    </Text>
                    <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink, marginTop: 2 }}>
                      {sp.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: theme.muted, marginTop: 2 }}>
                      {sp.instructor} · {sp.schedule}
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 }}>
                      <Users size={11} color={theme.secondary} />
                      <Text style={{ fontSize: 11.5, fontWeight: "600", color: theme.secondary }}>
                        {enrolledCount}/{sp.totalSpots} inscritos ({sp.spotsAvailable} cupos libres)
                      </Text>
                    </View>
                    {sp.enrolled && sp.enrollment?.qrCode && (
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: "600",
                          color: qrValidated ? theme.secondary : theme.amber,
                          marginTop: 4,
                        }}
                      >
                        QR {sp.enrollment.qrCode} ·{" "}
                        {qrValidated
                          ? `Asistencia validada (${sp.enrollment.attendanceValidatedAt})`
                          : "Asistencia QR pendiente"}
                      </Text>
                    )}
                  </View>
                  {sp.enrolled && (
                    <View style={{ gap: 6, alignItems: "flex-end" }}>
                      {!qrValidated && sp.enrollment?.qrCode && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onPress={() => validateSpecialtyAttendanceByQr(sp.enrollment!.qrCode)}
                        >
                          <QrCode size={12} color={theme.ink} />
                          <Text style={{ fontSize: 11, fontWeight: "700", color: theme.ink }}>
                            Asistencia
                          </Text>
                        </Button>
                      )}
                      {validated ? (
                        <View style={[styles.donePill, { backgroundColor: theme.accentSoft }]}>
                          <CheckCircle2 size={12} color={theme.amber} />
                          <Text style={{ fontSize: 11, fontWeight: "700", color: theme.amber }}>
                            Validada
                          </Text>
                        </View>
                      ) : (
                        <Button size="sm" onPress={() => validateSpecialtyByOrganizer(sp.id)}>
                          Aprobar
                        </Button>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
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
