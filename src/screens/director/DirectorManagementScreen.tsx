import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import {
  Award,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  Flag,
  Megaphone,
  Package,
  ShieldCheck,
  Utensils,
} from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { useCurrentClub } from "../../hooks/useCurrentClub";
import { Button, ListRow, PageHeader, SectionTitle } from "../../components/ui";

type DirectorManageTab = "registrations" | "competitions" | "internal" | "comms";

export function DirectorManagementScreen() {
  const {
    theme,
    camporee,
    navigate,
    openOnMap,
    submitRegistrationRequest,
    requestScoreReview,
    publishClubAnnouncement,
    addClubEquipment,
    addClubBudgetEntry,
  } = useAppState();
  const narrow = useWindowDimensions().width <= 360;
  const {
    club,
    ranked,
    members,
    campSite,
    announcements,
    equipment,
    budget,
    registrations,
  } = useCurrentClub();

  const [tab, setTab] = useState<DirectorManageTab>("registrations");
  const [regNotes, setRegNotes] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [eqName, setEqName] = useState("");
  const [eqQty, setEqQty] = useState("1");
  const [budgetConcept, setBudgetConcept] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");

  const pendingMembers = members.filter((m) => m.registrationStatus === "pending");
  const totalIncome = budget.filter((b) => b.type === "Ingreso").reduce((acc, b) => acc + b.amount, 0);
  const totalExpense = budget.filter((b) => b.type === "Gasto").reduce((acc, b) => acc + b.amount, 0);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Gestión del club"
        subtitle={`${club.name} · Administración interna`}
      />

      {/* En celulares angostos las 4 pestañas pasan a 2 filas para que no se monten. */}
      <View style={[styles.seg, { backgroundColor: theme.surface2 }, narrow && styles.segWrap]}>
        {(
          [
            ["registrations", "Inscripción"],
            ["competitions", "Competencias"],
            ["internal", "Interno"],
            ["comms", "Anuncios"],
          ] as const
        ).map(([k, lbl]) => {
          const active = tab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              style={[styles.segBtn, narrow && styles.segBtnHalf, active && { backgroundColor: theme.surface }]}
            >
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 11.5,
                  fontWeight: active ? "700" : "500",
                  color: active ? theme.ink : theme.muted,
                }}
              >
                {lbl}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {tab === "registrations" && (
        <View style={{ gap: 14 }}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <ClipboardCheck size={16} color={theme.secondary} />
              <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                Inscribir miembros a {camporee.name}
              </Text>
            </View>
            <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 18 }}>
              El director solicita la inscripción y el organizador la aprueba para habilitar las credenciales digitales.
            </Text>
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: theme.ink }}>
              Miembros pendientes de envío ({pendingMembers.length}):{" "}
              {pendingMembers.length > 0
                ? pendingMembers.map((m) => m.name).join(", ")
                : "Todos los miembros actuales ya fueron enviados."}
            </Text>
            <TextInput
              value={regNotes}
              onChangeText={setRegNotes}
              placeholder="Nota de documentación o permisos parentales..."
              placeholderTextColor={theme.muted}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
            />
            <Button
              fullWidth
              disabled={pendingMembers.length === 0 || !camporee.registrationsOpen}
              onPress={() => {
                submitRegistrationRequest(
                  pendingMembers.map((m) => m.name),
                  regNotes || "Documentación verificada por directiva del club.",
                );
                setRegNotes("");
              }}
            >
              Enviar solicitud al organizador
            </Button>
          </View>

          <SectionTitle title="Historial de solicitudes" />
          {registrations.map((r) => (
            <View
              key={r.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <Text style={{ fontSize: 13.5, fontWeight: "700", color: theme.ink }}>
                  {r.memberCount} miembro(s) · {r.submittedAt}
                </Text>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: r.status === "approved" ? theme.secondary : theme.amber,
                  }}
                >
                  {r.status === "approved" ? "APROBADA" : "EN REVISIÓN"}
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: theme.muted, marginTop: 4 }}>
                {r.memberNames.join(", ")} · Pago: {r.paymentStatus}
              </Text>
            </View>
          ))}
        </View>
      )}

      {tab === "competitions" && (
        <View style={{ gap: 12 }}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 6 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Flag size={15} color={theme.secondary} />
              <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                Evaluaciones de {club.name} ({ranked?.score ?? 980} pts)
              </Text>
            </View>
            <Text style={{ fontSize: 12, color: theme.muted }}>
              Las puntuaciones son de solo lectura. Si detectas una discrepancia, puedes enviar una solicitud formal de revisión al jurado.
            </Text>
          </View>

          {(ranked?.evaluations || []).map((ev) => (
            <View
              key={ev.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 8 }]}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                    {ev.competition}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.muted }}>
                    Evaluador: {ev.evaluator} · {ev.dateLabel}
                  </Text>
                </View>
                <Text style={{ fontSize: 17, fontWeight: "700", color: theme.ink }}>
                  {ev.totalScore}/{ev.maxScore}
                </Text>
              </View>

              {ev.penalty > 0 && (
                <Text style={{ fontSize: 12, color: theme.danger }}>
                  Penalización −{ev.penalty} pts: {ev.penaltyReason}
                </Text>
              )}

              {ev.reviewRequested ? (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                  <CheckCircle2 size={13} color={theme.secondary} />
                  <Text style={{ fontSize: 12, color: theme.secondary, fontWeight: "600" }}>
                    Revisión solicitada al jurado
                  </Text>
                </View>
              ) : (
                <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
                  <TextInput
                    value={reviewNote}
                    onChangeText={setReviewNote}
                    placeholder="Motivo de revisión..."
                    placeholderTextColor={theme.muted}
                    style={[
                      styles.input,
                      { flex: 1, backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
                    ]}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    onPress={() => {
                      requestScoreReview(
                        club.id,
                        ev.id,
                        reviewNote || "Solicitamos revisión del criterio de uniforme.",
                      );
                      setReviewNote("");
                    }}
                  >
                    Revisar
                  </Button>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {tab === "internal" && (
        <View style={{ gap: 14 }}>
          <View style={[styles.groupCard, { backgroundColor: theme.surface, borderColor: theme.line }]}>
            <ListRow
              grouped
              icon={<Utensils size={17} color={theme.secondary} />}
              title="Menú de comida del club"
              detail="Editar desayuno, almuerzo y cena por día"
              onPress={() => navigate("food")}
            />
            <View style={[styles.divider, { backgroundColor: theme.line }]} />
            <ListRow
              grouped
              icon={<Camera size={17} color={theme.secondary} />}
              title={`Fotos del campamento (${campSite?.parcelCode || "B-14"})`}
              detail="Subir fotos y referencia en CampMaps"
              onPress={() => openOnMap(campSite?.id || "clubs")}
            />
            <View style={[styles.divider, { backgroundColor: theme.line }]} />
            <ListRow
              grouped
              icon={<Award size={17} color={theme.secondary} />}
              title="Especialidades del camporee"
              detail="Explorar catálogo e inscribirse en talleres"
              onPress={() => navigate("specialties")}
            />
          </View>

          {/* Equipment Inventory */}
          <SectionTitle title="Inventario de equipos" action={`${equipment.length} ítems`} />
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
            {equipment.map((eq) => (
              <View key={eq.id} style={styles.invRow}>
                <Package size={14} color={theme.secondary} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: theme.ink }}>
                    {eq.name} (×{eq.quantity})
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.muted }}>
                    Resp. {eq.responsible} · {eq.condition}
                  </Text>
                </View>
              </View>
            ))}
            <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
              <TextInput
                value={eqName}
                onChangeText={setEqName}
                placeholder="Nuevo equipo (ej. Soga 20m)"
                placeholderTextColor={theme.muted}
                style={[styles.input, { flex: 1, backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
              />
              <Button
                size="sm"
                variant="secondary"
                onPress={() => {
                  if (!eqName.trim()) return;
                  addClubEquipment({
                    name: eqName.trim(),
                    quantity: Number(eqQty) || 1,
                    condition: "Óptimo",
                    responsible: "Directiva",
                  });
                  setEqName("");
                }}
              >
                Agregar
              </Button>
            </View>
          </View>

          {/* Club Budget */}
          <SectionTitle title="Presupuesto del club" />
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <View>
                <Text style={{ fontSize: 11, color: theme.muted }}>BALANCE DISPONIBLE</Text>
                <Text style={{ fontSize: 19, fontWeight: "700", color: theme.secondary }}>
                  RD$ {(totalIncome - totalExpense).toLocaleString("es-DO")}
                </Text>
              </View>
              <DollarSign size={18} color={theme.secondary} />
            </View>
            {budget.map((b) => (
              <View key={b.id} style={styles.invRow}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: "600", color: theme.ink }}>{b.concept}</Text>
                  <Text style={{ fontSize: 11, color: theme.muted }}>{b.dateLabel}</Text>
                </View>
                <Text
                  style={{
                    fontSize: 12.5,
                    fontWeight: "700",
                    color: b.type === "Ingreso" ? theme.secondary : theme.danger,
                  }}
                >
                  {b.type === "Ingreso" ? "+" : "−"}RD$ {b.amount.toLocaleString("es-DO")}
                </Text>
              </View>
            ))}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput
                value={budgetConcept}
                onChangeText={setBudgetConcept}
                placeholder="Concepto de gasto"
                placeholderTextColor={theme.muted}
                style={[styles.input, { flex: 1, backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
              />
              <TextInput
                value={budgetAmount}
                onChangeText={setBudgetAmount}
                keyboardType="numeric"
                placeholder="Monto"
                placeholderTextColor={theme.muted}
                style={[styles.input, { width: 88, backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
              />
              <Button
                size="sm"
                variant="secondary"
                onPress={() => {
                  const val = Number(budgetAmount);
                  if (!budgetConcept.trim() || !val) return;
                  addClubBudgetEntry({
                    concept: budgetConcept.trim(),
                    type: "Gasto",
                    amount: val,
                    dateLabel: "Hoy",
                  });
                  setBudgetConcept("");
                  setBudgetAmount("");
                }}
              >
                +
              </Button>
            </View>
          </View>
        </View>
      )}

      {tab === "comms" && (
        <View style={{ gap: 14 }}>
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Megaphone size={16} color={theme.secondary} />
              <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                Enviar anuncio a {club.name}
              </Text>
            </View>
            <View style={[styles.safetyNote, { backgroundColor: theme.bg }]}>
              <ShieldCheck size={13} color={theme.secondary} />
              <Text style={{ flex: 1, fontSize: 11.5, color: theme.muted }}>
                Los anuncios se publican de forma transparente para todo el club (protección al menor activa).
              </Text>
            </View>
            <TextInput
              value={annTitle}
              onChangeText={setAnnTitle}
              placeholder="Título del aviso (ej. Reunión en parcela B-14)"
              placeholderTextColor={theme.muted}
              style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
            />
            <TextInput
              value={annBody}
              onChangeText={setAnnBody}
              multiline
              numberOfLines={3}
              placeholder="Detalle del anuncio para tus acampantes..."
              placeholderTextColor={theme.muted}
              style={[styles.textArea, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
            />
            <Button
              fullWidth
              onPress={() => {
                if (!annTitle.trim() || !annBody.trim()) return;
                publishClubAnnouncement(annTitle, annBody, true);
                setAnnTitle("");
                setAnnBody("");
              }}
            >
              Publicar anuncio del club
            </Button>
          </View>

          <SectionTitle title="Anuncios recientes" />
          {announcements.map((a) => (
            <View
              key={a.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>{a.title}</Text>
              <Text style={{ fontSize: 12.5, color: theme.muted, marginTop: 4, lineHeight: 18 }}>
                {a.body}
              </Text>
              <Text style={{ fontSize: 11, color: theme.secondary, marginTop: 6 }}>
                {a.authorName} · {a.createdAt}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  seg: { flexDirection: "row", padding: 3, borderRadius: 12 },
  segWrap: { flexWrap: "wrap", rowGap: 3 },
  segBtnHalf: { flexBasis: "50%", flexGrow: 0 },
  segBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  groupCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 62 },
  invRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  safetyNote: { flexDirection: "row", alignItems: "center", gap: 7, padding: 10, borderRadius: 10 },
  input: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  textArea: {
    minHeight: 82,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontSize: 13,
    textAlignVertical: "top",
  },
});
