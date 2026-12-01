import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  QrCode,
  ShieldCheck,
  UserPlus,
  Users,
} from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { useCurrentClub } from "../../hooks/useCurrentClub";
import type { ClubPosition, MemberCategory } from "../../types";
import { BottomSheet } from "../../components/BottomSheet";
import { Button, PageHeader, SearchInput, SectionTitle } from "../../components/ui";

type ClubTab = "members" | "units" | "attendance" | "progress";

export function DirectorClubScreen() {
  const {
    theme,
    navigate,
    addClubMember,
    toggleClubMeetingAttendance,
    masterGuideRequirements,
    reviewMasterGuideRequirement,
  } = useAppState();
  const { club, members } = useCurrentClub();

  const [tab, setTab] = useState<ClubTab>("members");
  const [query, setQuery] = useState("");
  const [showMinorDetails, setShowMinorDetails] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  // New member modal state
  const [newName, setNewName] = useState("");
  const [newUnit, setNewUnit] = useState("Unidad Leones");
  const [newCat, setNewCat] = useState<MemberCategory>("Conquistador");
  const [newRole, setNewRole] = useState<ClubPosition>("Miembro");

  // Feedback input for Master Guide review
  const [feedbackMap, setFeedbackMap] = useState<Record<string, string>>({});

  const filteredMembers = useMemo(
    () =>
      members.filter(
        (m) =>
          m.name.toLowerCase().includes(query.toLowerCase()) ||
          m.unitName.toLowerCase().includes(query.toLowerCase()) ||
          m.code.toLowerCase().includes(query.toLowerCase()),
      ),
    [members, query],
  );

  const units = useMemo(() => {
    const map = new Map<string, typeof members>();
    members.forEach((m) => {
      const list = map.get(m.unitName) || [];
      list.push(m);
      map.set(m.unitName, list);
    });
    return Array.from(map.entries());
  }, [members]);

  const handleAddMember = () => {
    if (newName.trim().length < 3) return;
    const prefix = newCat === "Aventurero" ? "AV" : newCat === "Conquistador" ? "CQ" : "GM";
    addClubMember({
      name: newName.trim(),
      code: `${prefix}-2027-${Math.floor(1000 + Math.random() * 8999)}`,
      unitName: newUnit.trim() || "Unidad Leones",
      category: newCat,
      role: newRole,
      isMinor: newCat !== "Guía Mayor",
    });
    setNewName("");
    setAddOpen(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title={`Mi club · ${club.name}`}
        subtitle="Gestión exclusiva de miembros, unidades y progreso"
        action={
          <Button size="sm" onPress={() => setAddOpen(true)}>
            <UserPlus size={14} color={theme.primaryInk} />
            <Text style={{ color: theme.primaryInk, fontSize: 12, fontWeight: "600" }}>Nuevo</Text>
          </Button>
        }
      />

      {/* Contextual Tabs required by Section 5 */}
      <View style={[styles.seg, { backgroundColor: theme.surface2 }]}>
        {(
          [
            ["members", "Miembros"],
            ["units", "Unidades"],
            ["attendance", "Asistencia"],
            ["progress", "Progreso"],
          ] as const
        ).map(([k, lbl]) => {
          const active = tab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              style={[styles.segBtn, active && { backgroundColor: theme.surface }]}
            >
              <Text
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

      {tab === "members" && (
        <View style={{ gap: 12 }}>
          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar miembro, unidad o código CampID..."
          />

          <Pressable
            onPress={() => setShowMinorDetails((v) => !v)}
            style={[styles.privacyBar, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <ShieldCheck size={14} color={theme.secondary} />
            <Text style={{ flex: 1, fontSize: 12, color: theme.muted }}>
              Protección al menor: códigos de menores {showMinorDetails ? "visibles" : "ocultos"}
            </Text>
            {showMinorDetails ? (
              <EyeOff size={15} color={theme.ink} />
            ) : (
              <Eye size={15} color={theme.ink} />
            )}
          </Pressable>

          {filteredMembers.map((m) => (
            <View
              key={m.id}
              style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>{m.name}</Text>
                <Text style={{ fontSize: 12, color: theme.muted }}>
                  {m.category} · {m.unitName} · {m.role}
                </Text>
                <Text style={{ fontSize: 11, color: theme.muted, marginTop: 2 }}>
                  ID: {m.isMinor && !showMinorDetails ? "••••-•••• (protegido)" : m.code}
                </Text>
              </View>
              <View
                style={[
                  styles.statusPill,
                  {
                    backgroundColor:
                      m.registrationStatus === "approved" ? theme.secondarySoft : theme.accentSoft,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: "700",
                    color: m.registrationStatus === "approved" ? theme.secondary : theme.amber,
                  }}
                >
                  {m.registrationStatus === "approved" ? "Inscrito" : "Pendiente"}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {tab === "units" && (
        <View style={{ gap: 10 }}>
          <SectionTitle title="Unidades del club" action={`${units.length} grupos`} />
          {units.map(([unitName, list]) => (
            <View
              key={unitName}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 8 }]}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                  <Users size={15} color={theme.secondary} />
                  <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                    {unitName}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, fontWeight: "600", color: theme.secondary }}>
                  {list.length} integrante(s)
                </Text>
              </View>
              {list.map((m) => (
                <Text key={m.id} style={{ fontSize: 12.5, color: theme.muted }}>
                  • {m.name} ({m.role})
                </Text>
              ))}
            </View>
          ))}
        </View>
      )}

      {tab === "attendance" && (
        <View style={{ gap: 12 }}>
          <Button fullWidth onPress={() => navigate("scanner")}>
            <QrCode size={15} color={theme.primaryInk} />
            <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>
              Escanear asistencia interna del club
            </Text>
          </Button>

          <View style={[styles.privacyBar, { backgroundColor: theme.bg, borderColor: theme.line }]}>
            <Lock size={13} color={theme.muted} />
            <Text style={{ flex: 1, fontSize: 11.5, color: theme.muted }}>
              La asistencia oficial del camporee es de solo lectura (generada por organizadores). Puedes gestionar la asistencia interna de tu club abajo.
            </Text>
          </View>

          {members.map((m) => (
            <View
              key={m.id}
              style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>{m.name}</Text>
                <Text style={{ fontSize: 11.5, color: theme.muted }}>
                  Oficial camporee: {m.checkedIn ? `Validado (${m.checkedInAt || "Hoy"})` : "Pendiente"}
                </Text>
              </View>
              <Pressable
                onPress={() => toggleClubMeetingAttendance(m.id)}
                style={[
                  styles.statusPill,
                  {
                    backgroundColor: m.clubMeetingPresent ? theme.secondarySoft : theme.bg,
                    borderWidth: 1,
                    borderColor: m.clubMeetingPresent ? theme.secondary : theme.line,
                  },
                ]}
              >
                {m.clubMeetingPresent && <Check size={11} color={theme.secondary} />}
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "600",
                    color: m.clubMeetingPresent ? theme.secondary : theme.muted,
                  }}
                >
                  {m.clubMeetingPresent ? "En club" : "Marcar"}
                </Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      {tab === "progress" && (
        <View style={{ gap: 12 }}>
          <SectionTitle title="Carpeta digital de Guía Mayor · Daniel Martínez" />
          {masterGuideRequirements.map((req) => (
            <View
              key={req.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 8 }]}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary }}>
                  {req.section.toUpperCase()}
                </Text>
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: "700",
                    color:
                      req.status === "approved"
                        ? theme.secondary
                        : req.status === "submitted"
                          ? theme.amber
                          : theme.muted,
                  }}
                >
                  {req.status === "approved"
                    ? "APROBADO"
                    : req.status === "submitted"
                      ? "EN REVISIÓN"
                      : req.status === "changes_requested"
                        ? "CON OBSERVACIONES"
                        : "PENDIENTE"}
                </Text>
              </View>

              <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>{req.title}</Text>
              {req.evidenceText && (
                <Text style={{ fontSize: 12, color: theme.muted }}>
                  Evidencia: {req.evidenceText}
                </Text>
              )}

              {req.status === "submitted" && (
                <View style={{ gap: 8, marginTop: 4 }}>
                  <TextInput
                    value={feedbackMap[req.id] || ""}
                    onChangeText={(t) => setFeedbackMap((prev) => ({ ...prev, [req.id]: t }))}
                    placeholder="Retroalimentación para el acampante..."
                    placeholderTextColor={theme.muted}
                    style={[
                      styles.input,
                      { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
                    ]}
                  />
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Button
                      size="sm"
                      style={{ flex: 1 }}
                      onPress={() =>
                        reviewMasterGuideRequirement(req.id, "approved", feedbackMap[req.id] || "")
                      }
                    >
                      <CheckCircle2 size={14} color={theme.primaryInk} />
                      <Text style={{ color: theme.primaryInk, fontSize: 12, fontWeight: "600" }}>
                        Aprobar
                      </Text>
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      style={{ flex: 1 }}
                      onPress={() =>
                        reviewMasterGuideRequirement(
                          req.id,
                          "changes_requested",
                          feedbackMap[req.id] || "Adjuntar evidencia adicional.",
                        )
                      }
                    >
                      Solicitar ajustes
                    </Button>
                  </View>
                </View>
              )}

              {req.status === "approved" && (
                <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                  <BadgeCheck size={13} color={theme.secondary} />
                  <Text style={{ fontSize: 11.5, color: theme.secondary }}>
                    Aprobado por {req.reviewerName} · {req.reviewedAt}
                  </Text>
                </View>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Add Member Sheet */}
      <BottomSheet
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Registrar miembro en el club"
        subtitle={`Se vinculará exclusivamente a ${club.name}`}
      >
        <View style={{ gap: 12 }}>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="Nombre completo del participante"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
          <TextInput
            value={newUnit}
            onChangeText={setNewUnit}
            placeholder="Unidad (ej. Unidad Leones)"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
          <View style={{ flexDirection: "row", gap: 6 }}>
            {(["Aventurero", "Conquistador", "Guía Mayor"] as MemberCategory[]).map((c) => {
              const active = newCat === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => setNewCat(c)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: active ? theme.primary : theme.bg,
                      borderColor: active ? theme.primary : theme.line,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: "600", color: active ? theme.primaryInk : theme.ink }}>
                    {c}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            {(["Miembro", "Capitán de Unidad", "Consejero", "Secretario"] as ClubPosition[]).map((r) => {
              const active = newRole === r;
              return (
                <Pressable
                  key={r}
                  onPress={() => setNewRole(r)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: active ? theme.secondarySoft : theme.bg,
                      borderColor: active ? theme.secondary : theme.line,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: "600", color: active ? theme.secondary : theme.ink }}>
                    {r}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Button fullWidth onPress={handleAddMember}>
            Guardar miembro
          </Button>
        </View>
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  seg: { flexDirection: "row", padding: 3, borderRadius: 12 },
  segBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  privacyBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  input: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  catChip: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
});
