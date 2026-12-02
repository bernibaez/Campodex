import React, { useMemo, useState } from "react";
import {
  Image,
  Modal,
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
  CheckCircle2,
  Compass,
  Edit3,
  HeartPulse,
  Leaf,
  MapPin,
  Maximize2,
  Navigation,
  Plus,
  QrCode,
  Scissors,
  Shield,
  Sparkles,
  TentTree,
  User,
  Utensils,
  X,
} from "lucide-react-native";
import { resolveCampImage } from "../data";
import { useAppState } from "../state/AppState";
import { ROLE_LABELS, usePermissions } from "../permissions";
import { useStaticQrMatrix } from "../hooks/useCamporeeHooks";
import type { Specialty, SpecialtyCategory } from "../types";
import { BottomSheet } from "../components/BottomSheet";
import { QrSvg } from "../components/QrSvg";
import { SpecialtyPublisherForm } from "../components/SpecialtyPublisherForm";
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

export function CamporeeWorkshopsScreen() {
  const {
    theme,
    user,
    role,
    specialties,
    toggleSpecialtyRequirement,
    toggleSpecialtyEnrollment,
    validateSpecialtyByOrganizer,
    openOnMap,
    completedSpecialtiesCount,
  } = useAppState();
  const { can } = usePermissions();
  const canCreateSpecialty = can("specialties.create");
  const canEnrollSpecialty = can("specialties.enroll");
  const canValidateSpecialty = can("specialties.validate");
  // Los requisitos solo los marca quien puede aprobar especialidades (director u organizador).
  const canMarkRequirements = can("specialties.award");

  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<"Todas" | SpecialtyCategory>("Todas");
  const [tab, setTab] = useState<StatusTab>("Todas");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [publishSheetOpen, setPublishSheetOpen] = useState(false);
  const [qrFullscreen, setQrFullscreen] = useState(false);

  const [enrollFormOpen, setEnrollFormOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formClub, setFormClub] = useState("");
  const [formZone, setFormZone] = useState("");
  const [formError, setFormError] = useState("");

  const selected = useMemo(
    () => specialties.find((s) => s.id === selectedId) || null,
    [specialties, selectedId],
  );

  const activeQrCode =
    selected?.enrollment?.qrCode ||
    (selected ? `SP-${selected.id.replace(/^sp-/i, "").slice(0, 4).toUpperCase()}-2027` : "SP-DEMO");
  const activeQrPayload =
    selected?.enrollment?.qrPayload ||
    (selected ? `CAMPODEX:SP|${selected.id}|${activeQrCode}|${user.uniqueCode}` : "CAMPODEX:DEMO");
  const enrollmentQrMatrix = useStaticQrMatrix(activeQrPayload);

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
        subtitle={
          canCreateSpecialty
            ? `${specialties.length} publicadas · Gestión del organizador`
            : `${completedSpecialtiesCount} aprobadas · Inscripción abierta (${ROLE_LABELS[role]})`
        }
        back
        action={
          canCreateSpecialty ? (
            <Button size="sm" onPress={() => setPublishSheetOpen(true)}>
              <Plus size={14} color={theme.primaryInk} />
              <Text style={{ color: theme.primaryInk, fontSize: 12, fontWeight: "700" }}>
                Publicar
              </Text>
            </Button>
          ) : undefined
        }
      />

      {canCreateSpecialty && (
        <Pressable
          onPress={() => setPublishSheetOpen(true)}
          style={[
            styles.itemCard,
            { backgroundColor: theme.secondarySoft, borderColor: `${theme.secondary}35` },
          ]}
        >
          <View style={[styles.emblem, { backgroundColor: theme.primary }]}>
            <Plus size={18} color="#EFC43B" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary }}>
              PANEL ORGANIZADOR
            </Text>
            <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink, marginTop: 1 }}>
              Agregar nueva especialidad al camporee
            </Text>
            <Text style={{ fontSize: 12, color: theme.muted, marginTop: 1 }}>
              Publica cupos, horario y requisitos para acampantes y directores
            </Text>
          </View>
        </Pressable>
      )}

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
            <Image
              source={resolveCampImage(selected.coverImage, false, "bibleCards")}
              style={{ width: "100%", height: 148, borderRadius: 14 }}
              resizeMode="cover"
            />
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
                    <Text style={styles.voucherLabel}>{ROLE_LABELS[role]}:</Text>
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

                {/* Pase QR de Asistencia para el Evaluador */}
                <Pressable
                  onPress={() => setQrFullscreen(true)}
                  style={styles.qrPassPanel}
                >
                  <View style={styles.qrPassHeader}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                      <QrCode size={13} color="#102C36" />
                      <Text style={{ fontSize: 11.5, fontWeight: "700", color: "#102C36" }}>
                        QR de asistencia · {activeQrCode}
                      </Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                      <Maximize2 size={11} color="#173D32" />
                      <Text style={{ fontSize: 11, fontWeight: "600", color: "#173D32" }}>
                        Ampliar
                      </Text>
                    </View>
                  </View>

                  <View style={{ alignItems: "center", paddingVertical: 8 }}>
                    <QrSvg matrix={enrollmentQrMatrix} size={148} color="#102C36" />
                  </View>

                  {selected.enrollment?.attendanceValidated ? (
                    <View style={styles.qrValidatedPill}>
                      <CheckCircle2 size={13} color="#173D32" />
                      <Text style={{ fontSize: 11.5, fontWeight: "700", color: "#173D32" }}>
                        Asistencia validada · {selected.enrollment.attendanceValidatedAt}
                      </Text>
                    </View>
                  ) : (
                    <Text
                      style={{
                        fontSize: 11,
                        color: "#5F7177",
                        textAlign: "center",
                        lineHeight: 15,
                      }}
                    >
                      Muestra este código QR al evaluador o instructor para registrar tu asistencia.
                    </Text>
                  )}
                </Pressable>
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

            <ProgressBar
              value={calcPct(selected)}
              label={canMarkRequirements ? "Checklist (lo marca el instructor)" : "Avance validado por tu instructor"}
            />
            {!canMarkRequirements && (
              <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
                Tu avance lo marca tu director u organizador al leer tu QR. Así nadie puede darse por
                completada una especialidad.
              </Text>
            )}

            <View style={{ gap: 8 }}>
              {selected.requirements.map((req) => (
                <Pressable
                  key={req.id}
                  disabled={!canMarkRequirements}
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
              {canEnrollSpecialty ? (
                selected.enrolled ? (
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
                    disabled={selected.spotsAvailable <= 0}
                    onPress={() => handleOpenEnrollForm(selected)}
                  >
                    {selected.spotsAvailable > 0 ? "Inscribirme" : "Sin cupos"}
                  </Button>
                )
              ) : canValidateSpecialty && selected.validationStatus !== "validated" ? (
                <Button
                  variant="primary"
                  style={{ flex: 1 }}
                  onPress={() => validateSpecialtyByOrganizer(selected.id)}
                >
                  Validar especialidad
                </Button>
              ) : null}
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

      {/* Organizer Publish Specialty Modal */}
      {canCreateSpecialty && (
        <BottomSheet
          open={publishSheetOpen}
          onClose={() => setPublishSheetOpen(false)}
          title="Publicar nueva especialidad"
          subtitle="Disponible para acampantes y directores"
        >
          <SpecialtyPublisherForm onPublished={() => setPublishSheetOpen(false)} />
        </BottomSheet>
      )}

      {/* Fullscreen Scannable Specialty QR Pass Modal */}
      <Modal
        visible={qrFullscreen && Boolean(selected?.enrolled)}
        transparent
        animationType="fade"
        onRequestClose={() => setQrFullscreen(false)}
      >
        <View style={styles.qrModalBackdrop}>
          <View style={styles.qrModalCard}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: "#173D32", letterSpacing: 1 }}>
                  PASE QR DE ESPECIALIDAD · CAMPODEX
                </Text>
                <Text style={{ fontSize: 17, fontWeight: "700", color: "#102C36", marginTop: 2 }}>
                  {selected?.name}
                </Text>
              </View>
              <Pressable onPress={() => setQrFullscreen(false)} style={styles.qrModalClose}>
                <X size={18} color="#102C36" />
              </Pressable>
            </View>

            <View style={{ paddingVertical: 14, alignItems: "center" }}>
              <QrSvg matrix={enrollmentQrMatrix} size={230} color="#102C36" />
            </View>

            <Text style={{ fontSize: 16, fontWeight: "800", color: "#102C36", letterSpacing: 1.2 }}>
              {activeQrCode}
            </Text>
            <Text style={{ fontSize: 12.5, color: "#5F7177", marginTop: 4, textAlign: "center" }}>
              {selected?.enrollment?.fullName || user.fullName} ({ROLE_LABELS[selected?.enrollment?.role || role]}) ·{" "}
              {selected?.enrollment?.club || user.clubName}
            </Text>
            <Text style={{ fontSize: 11.5, color: "#68776E", marginTop: 2 }}>
              {selected?.location} · {selected?.schedule}
            </Text>

            {selected?.enrollment?.attendanceValidated ? (
              <View style={[styles.qrValidatedPill, { marginTop: 12 }]}>
                <CheckCircle2 size={14} color="#173D32" />
                <Text style={{ fontSize: 12, fontWeight: "700", color: "#173D32" }}>
                  Asistencia validada ({selected.enrollment.attendanceValidatedAt})
                </Text>
              </View>
            ) : (
              <Text style={{ fontSize: 11.5, color: "#68776E", marginTop: 10, textAlign: "center" }}>
                Presenta este QR al evaluador para validar tu asistencia en la estación.
              </Text>
            )}
          </View>
        </View>
      </Modal>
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
  qrPassPanel: {
    marginTop: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
  },
  qrPassHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  qrValidatedPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "#E7EFEA",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  qrModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(16,44,54,0.88)",
    alignItems: "center",
    justifyContent: "center",
    padding: 22,
  },
  qrModalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    alignItems: "center",
  },
  qrModalClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F2F4F1",
    alignItems: "center",
    justifyContent: "center",
  },
});
