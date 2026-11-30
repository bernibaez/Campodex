import React, { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  AlertCircle,
  BadgeCheck,
  Check,
  Compass,
  Edit3,
  HeartPulse,
  Leaf,
  MapPin,
  Navigation,
  Scissors,
  Shield,
  Sparkles,
  TentTree,
  User,
  Utensils,
  X,
} from "lucide-react-native";
import { useAppState } from "../state/AppState";
import type { Specialty, SpecialtyCategory } from "../types";
import { BottomSheet } from "../components/BottomSheet";
import {
  Button,
  Chip,
  PageHeader,
  ProgressBar,
  SearchInput,
  SectionTitle,
} from "../components/ui";

const CATS: ("Todas" | SpecialtyCategory)[] = [
  "Todas",
  "Naturaleza",
  "Salud y ciencia",
  "Actividades recreativas",
  "Artes y habilidades manuales",
  "Actividades misioneras",
  "Vocacionales",
  "Habilidades domésticas",
];

const ZONE_OPTIONS = [
  "Zona 1 (Norte)",
  "Zona 2 (Central)",
  "Zona 3 (Sur)",
  "Zona 4 (Este)",
];

type StatusTab = "Todas" | "En progreso" | "Completadas" | "Disponibles";

function CatIcon({ cat, color }: { cat: SpecialtyCategory; color: string }) {
  switch (cat) {
    case "Naturaleza":
      return <Leaf size={17} color={color} />;
    case "Salud y ciencia":
      return <HeartPulse size={17} color={color} />;
    case "Actividades recreativas":
      return <TentTree size={17} color={color} />;
    case "Artes y habilidades manuales":
      return <Scissors size={17} color={color} />;
    case "Actividades misioneras":
      return <Compass size={17} color={color} />;
    case "Vocacionales":
      return <Sparkles size={17} color={color} />;
    case "Habilidades domésticas":
      return <Utensils size={17} color={color} />;
  }
}

function calcPct(sp: Specialty) {
  if (!sp.requirements.length) return 0;
  return Math.round(
    (sp.requirements.filter((r) => r.completed).length / sp.requirements.length) * 100,
  );
}

export function SpecialtiesScreen() {
  const {
    theme,
    user,
    specialties,
    toggleSpecialtyRequirement,
    toggleSpecialtyEnrollment,
    openOnMap,
    completedSpecialtiesCount,
  } = useAppState();

  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<"Todas" | SpecialtyCategory>("Todas");
  const [tab, setTab] = useState<StatusTab>("Todas");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [enrollFormOpen, setEnrollFormOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formClub, setFormClub] = useState("");
  const [formZone, setFormZone] = useState("");
  const [formError, setFormError] = useState("");

  const selected = useMemo(
    () => specialties.find((s) => s.id === selectedId) || null,
    [specialties, selectedId],
  );

  const filtered = useMemo(() => {
    return specialties.filter((sp) => {
      const pct = calcPct(sp);
      const completed = sp.validationStatus === "validated" || pct === 100;
      if (tab === "En progreso" && (!sp.enrolled || completed)) return false;
      if (tab === "Completadas" && !completed) return false;
      if (tab === "Disponibles" && sp.enrolled) return false;
      if (cat !== "Todas" && sp.category !== cat) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          sp.name.toLowerCase().includes(q) ||
          sp.category.toLowerCase().includes(q) ||
          sp.instructor.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [specialties, tab, cat, query]);

  const handleOpenEnrollForm = (sp: Specialty) => {
    setFormName(sp.enrollment?.fullName || user.fullName || "");
    setFormClub(sp.enrollment?.club || user.clubName || "");
    setFormZone(sp.enrollment?.zone || user.districtName || "Zona 2 (Central)");
    setFormError("");
    setEnrollFormOpen(true);
  };

  const handleSubmitEnrollment = () => {
    if (!formName.trim() || !formClub.trim() || !formZone.trim()) {
      setFormError("Por favor completa todos los campos: nombre y apellido, club y zona.");
      return;
    }
    if (!selected) return;

    toggleSpecialtyEnrollment(selected.id, {
      fullName: formName.trim(),
      club: formClub.trim(),
      zone: formZone.trim(),
    });
    setEnrollFormOpen(false);
    setFormError("");
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Especialidades"
        subtitle={`${completedSpecialtiesCount} aprobadas · Formación y destrezas`}
        back
      />

      <SearchInput
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar especialidad, instructor o área"
      />

      <View style={[styles.tabs, { backgroundColor: theme.surface2 }]}>
        {(["Todas", "En progreso", "Completadas", "Disponibles"] as StatusTab[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tabBtn, tab === t && { backgroundColor: theme.surface }]}
          >
            <Text
              numberOfLines={1}
              style={{
                fontSize: 11,
                fontWeight: tab === t ? "700" : "500",
                color: tab === t ? theme.ink : theme.muted,
              }}
            >
              {t}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {CATS.map((c) => (
          <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />
        ))}
      </ScrollView>

      <SectionTitle title="Catálogo" />

      <View style={{ gap: 10 }}>
        {filtered.map((sp) => {
          const pct = calcPct(sp);
          const validated = sp.validationStatus === "validated";
          return (
            <Pressable
              key={sp.id}
              onPress={() => setSelectedId(sp.id)}
              style={[
                styles.itemCard,
                { backgroundColor: theme.surface, borderColor: theme.line },
              ]}
            >
              <View
                style={[
                  styles.emblem,
                  {
                    backgroundColor: validated
                      ? theme.accentSoft
                      : sp.enrolled
                        ? theme.secondarySoft
                        : theme.bg,
                  },
                ]}
              >
                <CatIcon
                  cat={sp.category}
                  color={validated ? theme.amber : theme.secondary}
                />
                <Text
                  style={{
                    color: validated ? theme.amber : theme.ink,
                    fontSize: 9.5,
                    fontWeight: "700",
                    marginTop: 2,
                  }}
                >
                  {pct}%
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.cardHeaderTagRow}>
                  <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary }}>
                    {sp.category.toUpperCase()} · {sp.difficulty.toUpperCase()}
                  </Text>
                  {sp.enrolled && (
                    <View
                      style={[
                        styles.enrolledMiniTag,
                        { backgroundColor: validated ? theme.accentSoft : theme.secondarySoft },
                      ]}
                    >
                      <BadgeCheck
                        size={10}
                        color={validated ? theme.amber : theme.secondary}
                      />
                      <Text
                        style={[
                          styles.enrolledMiniTagText,
                          { color: validated ? theme.amber : theme.secondary },
                        ]}
                      >
                        {validated ? "Validada" : "Inscrito"}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink, marginTop: 2 }}>
                  {sp.name}
                </Text>
                <Text style={{ fontSize: 12, color: theme.muted, marginTop: 2 }}>
                  {sp.instructor} ·{" "}
                  {validated
                    ? "Completada"
                    : sp.enrolled
                      ? `${pct}% completado`
                      : `${sp.spotsAvailable} cupos disponibles`}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Main Specialty Detail BottomSheet */}
      <BottomSheet
        open={Boolean(selected) && !enrollFormOpen}
        onClose={() => setSelectedId(null)}
        title={selected?.name}
        subtitle={selected ? `${selected.category} · ${selected.difficulty}` : ""}
      >
        {selected && (
          <View style={{ gap: 14 }}>
            <View
              style={[
                styles.valBadge,
                {
                  backgroundColor:
                    selected.validationStatus === "validated"
                      ? theme.accentSoft
                      : theme.secondarySoft,
                },
              ]}
            >
              <BadgeCheck
                size={15}
                color={
                  selected.validationStatus === "validated" ? theme.amber : theme.secondary
                }
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color:
                    selected.validationStatus === "validated" ? theme.amber : theme.secondary,
                }}
              >
                {selected.validationStatus === "validated"
                  ? "Validada por instructor"
                  : selected.validationStatus === "pending"
                    ? "Pendiente de validación por instructor"
                    : "En curso · Sin enviar a validación"}
              </Text>
            </View>

            {selected.enrolled && (
              <View style={styles.voucherCard}>
                <View style={styles.voucherTop}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <BadgeCheck size={15} color="#EFC43B" />
                    <Text style={styles.voucherTitle}>Ficha de inscripción</Text>
                  </View>
                  <Pressable
                    onPress={() => handleOpenEnrollForm(selected)}
                    style={styles.editVoucherBtn}
                    hitSlop={8}
                  >
                    <Edit3 size={12} color="#EFC43B" />
                    <Text style={styles.editVoucherBtnText}>Modificar</Text>
                  </Pressable>
                </View>

                <View style={styles.voucherGrid}>
                  <View style={styles.voucherItem}>
                    <Text style={styles.voucherLabel}>Acampante:</Text>
                    <Text style={styles.voucherVal}>
                      {selected.enrollment?.fullName || user.fullName}
                    </Text>
                  </View>
                  <View style={styles.voucherItem}>
                    <Text style={styles.voucherLabel}>Club:</Text>
                    <Text style={styles.voucherVal}>
                      {selected.enrollment?.club || user.clubName}
                    </Text>
                  </View>
                  <View style={styles.voucherItem}>
                    <Text style={styles.voucherLabel}>Zona:</Text>
                    <Text style={styles.voucherVal}>
                      {selected.enrollment?.zone || user.districtName || "Zona Central"}
                    </Text>
                  </View>
                  <View style={styles.voucherItem}>
                    <Text style={styles.voucherLabel}>Estación:</Text>
                    <Text style={styles.voucherVal}>
                      {selected.location} ({selected.schedule})
                    </Text>
                  </View>
                </View>
              </View>
            )}

            <Text style={{ fontSize: 13.5, lineHeight: 20, color: theme.ink }}>
              {selected.description}
            </Text>

            <View style={[styles.infoBox, { backgroundColor: theme.bg }]}>
              <Text style={{ fontSize: 12.5, color: theme.ink }}>
                <Text style={{ fontWeight: "700" }}>Instructor: </Text>
                {selected.instructor}
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.ink }}>
                <Text style={{ fontWeight: "700" }}>Horario: </Text>
                {selected.schedule}
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.ink }}>
                <Text style={{ fontWeight: "700" }}>Estación: </Text>
                {selected.location} ({selected.spotsAvailable}/{selected.totalSpots} cupos)
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.ink }}>
                <Text style={{ fontWeight: "700" }}>Materiales: </Text>
                {selected.materials.join(", ")}
              </Text>
            </View>

            <ProgressBar value={calcPct(selected)} label="Checklist interactivo" />

            <View style={{ gap: 8 }}>
              {selected.requirements.map((req) => (
                <Pressable
                  key={req.id}
                  onPress={() => toggleSpecialtyRequirement(selected.id, req.id)}
                  style={[
                    styles.checkRow,
                    {
                      backgroundColor: req.completed ? theme.secondarySoft : theme.surface,
                      borderColor: req.completed ? theme.secondary : theme.line,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.checkCircle,
                      {
                        backgroundColor: req.completed ? theme.secondary : theme.bg,
                        borderColor: req.completed ? theme.secondary : theme.line,
                      },
                    ]}
                  >
                    {req.completed && <Check size={12} color="#F7F8F5" />}
                  </View>
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 13,
                      fontWeight: req.completed ? "600" : "400",
                      color: theme.ink,
                    }}
                  >
                    {req.text}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: "row", gap: 10 }}>
              {selected.enrolled ? (
                <Button
                  variant="soft"
                  style={{ flex: 1 }}
                  onPress={() => toggleSpecialtyEnrollment(selected.id)}
                >
                  Cancelar inscripción
                </Button>
              ) : (
                <Button
                  variant="primary"
                  style={{ flex: 1 }}
                  onPress={() => handleOpenEnrollForm(selected)}
                >
                  Inscribirme
                </Button>
              )}
              <Button
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => {
                  const loc = selected.locationId;
                  setSelectedId(null);
                  openOnMap(loc);
                }}
              >
                <Navigation size={14} color={theme.ink} />
                <Text style={{ color: theme.ink, fontWeight: "600" }}>Ver estación</Text>
              </Button>
            </View>
          </View>
        )}
      </BottomSheet>

      {/* Specialty Enrollment Form Modal */}
      <BottomSheet
        open={enrollFormOpen}
        onClose={() => {
          setEnrollFormOpen(false);
          setFormError("");
        }}
        title="Formulario de inscripción"
        subtitle={selected ? `${selected.name} · ${selected.schedule}` : ""}
      >
        <View style={{ gap: 14 }}>
          <View style={[styles.formNoteBox, { backgroundColor: theme.bg }]}>
            <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 18 }}>
              Registra tus datos oficiales (nombre y apellido, club y zona) para confirmar tu cupo.
            </Text>
          </View>

          {formError.length > 0 && (
            <View style={[styles.errorBox, { backgroundColor: theme.dangerSoft }]}>
              <AlertCircle size={15} color={theme.danger} />
              <Text style={{ fontSize: 12, color: theme.danger, fontWeight: "600", flex: 1 }}>
                {formError}
              </Text>
            </View>
          )}

          <View style={styles.formField}>
            <Text style={[styles.fieldLabel, { color: theme.ink }]}>
              Nombre y apellido <Text style={{ color: theme.danger }}>*</Text>
            </Text>
            <View
              style={[
                styles.formInputWrapper,
                { backgroundColor: theme.surface, borderColor: theme.line },
              ]}
            >
              <User size={15} color={theme.muted} />
              <TextInput
                value={formName}
                onChangeText={(text) => {
                  setFormName(text);
                  if (formError) setFormError("");
                }}
                placeholder="Ej. Daniel Martínez"
                placeholderTextColor={theme.muted}
                style={[styles.formInput, { color: theme.ink }]}
              />
              {formName.length > 0 && (
                <Pressable onPress={() => setFormName("")} hitSlop={6}>
                  <X size={14} color={theme.muted} />
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.formField}>
            <Text style={[styles.fieldLabel, { color: theme.ink }]}>
              Club <Text style={{ color: theme.danger }}>*</Text>
            </Text>
            <View
              style={[
                styles.formInputWrapper,
                { backgroundColor: theme.surface, borderColor: theme.line },
              ]}
            >
              <Shield size={15} color={theme.muted} />
              <TextInput
                value={formClub}
                onChangeText={(text) => {
                  setFormClub(text);
                  if (formError) setFormError("");
                }}
                placeholder="Ej. Leones de Judá"
                placeholderTextColor={theme.muted}
                style={[styles.formInput, { color: theme.ink }]}
              />
              {formClub.length > 0 && (
                <Pressable onPress={() => setFormClub("")} hitSlop={6}>
                  <X size={14} color={theme.muted} />
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.formField}>
            <Text style={[styles.fieldLabel, { color: theme.ink }]}>
              Zona en el Camporee <Text style={{ color: theme.danger }}>*</Text>
            </Text>
            <View
              style={[
                styles.formInputWrapper,
                { backgroundColor: theme.surface, borderColor: theme.line },
              ]}
            >
              <MapPin size={15} color={theme.muted} />
              <TextInput
                value={formZone}
                onChangeText={(text) => {
                  setFormZone(text);
                  if (formError) setFormError("");
                }}
                placeholder="Ej. Zona 2 (Central)"
                placeholderTextColor={theme.muted}
                style={[styles.formInput, { color: theme.ink }]}
              />
              {formZone.length > 0 && (
                <Pressable onPress={() => setFormZone("")} hitSlop={6}>
                  <X size={14} color={theme.muted} />
                </Pressable>
              )}
            </View>

            <View style={styles.zonePillsRow}>
              {ZONE_OPTIONS.map((z) => {
                const isSelected = formZone === z;
                return (
                  <Pressable
                    key={z}
                    onPress={() => {
                      setFormZone(z);
                      if (formError) setFormError("");
                    }}
                    style={[
                      styles.zoneQuickPill,
                      {
                        backgroundColor: isSelected ? theme.primary : theme.bg,
                        borderColor: isSelected ? theme.primary : theme.line,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "600",
                        color: isSelected ? theme.primaryInk : theme.ink,
                      }}
                    >
                      {z}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
            <Button
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => {
                setEnrollFormOpen(false);
                setFormError("");
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="primary"
              style={{ flex: 1.4 }}
              onPress={handleSubmitEnrollment}
            >
              <Check size={14} color={theme.primaryInk} />
              <Text style={{ fontWeight: "600", color: theme.primaryInk }}>
                Confirmar
              </Text>
            </Button>
          </View>
        </View>
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  tabs: { flexDirection: "row", padding: 3, borderRadius: 12 },
  tabBtn: {
    flex: 1,
    minHeight: 34,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  cardHeaderTagRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  enrolledMiniTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  enrolledMiniTagText: {
    fontSize: 9.5,
    fontWeight: "700",
  },
  emblem: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  valBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  voucherCard: {
    backgroundColor: "#102C36",
    padding: 14,
    borderRadius: 14,
    gap: 10,
  },
  voucherTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  voucherTitle: {
    color: "#EFC43B",
    fontSize: 12,
    fontWeight: "700",
  },
  editVoucherBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(247,248,245,0.12)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  editVoucherBtnText: {
    color: "#F7F8F5",
    fontSize: 10.5,
    fontWeight: "600",
  },
  voucherGrid: { gap: 4 },
  voucherItem: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  voucherLabel: {
    color: "rgba(247,248,245,0.62)",
    fontSize: 12,
    fontWeight: "500",
    width: 88,
  },
  voucherVal: {
    color: "#F7F8F5",
    fontSize: 12.5,
    fontWeight: "600",
    flex: 1,
  },
  infoBox: { padding: 13, borderRadius: 12, gap: 5 },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  formNoteBox: { padding: 12, borderRadius: 12 },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  formField: { gap: 6 },
  fieldLabel: { fontSize: 12.5, fontWeight: "600" },
  formInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 44,
    paddingHorizontal: 13,
    borderRadius: 12,
    borderWidth: 1,
  },
  formInput: { flex: 1, fontSize: 13.5, height: "100%" },
  zonePillsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 4,
  },
  zoneQuickPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
});
