import React, { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  Award,
  BadgeCheck,
  Clock,
  FileText,
  Lock,
  Send,
  Upload,
} from "lucide-react-native";
import { CAMP_PHOTOS } from "../data";
import { useAppState } from "../state/AppState";
import type { MasterGuideRequirement } from "../types";
import { BottomSheet } from "../components/BottomSheet";
import { Button, Chip, PageHeader, ProgressBar } from "../components/ui";

const SECTIONS: ("Todas" | MasterGuideRequirement["section"])[] = [
  "Todas",
  "Prerrequisitos",
  "Desarrollo Espiritual",
  "Liderazgo",
  "Estilo de Vida y Campamento",
];

export function MasterGuideFolderScreen() {
  const { theme, user, role, masterGuideRequirements, submitMasterGuideEvidence } = useAppState();
  const [section, setSection] = useState<"Todas" | MasterGuideRequirement["section"]>("Todas");
  const [selectedReq, setSelectedReq] = useState<MasterGuideRequirement | null>(null);
  const [evidenceText, setEvidenceText] = useState("");
  const [evidenceDoc, setEvidenceDoc] = useState("");

  const approvedCount = masterGuideRequirements.filter((r) => r.status === "approved").length;
  const pct = Math.round((approvedCount / Math.max(1, masterGuideRequirements.length)) * 100);

  const visible = useMemo(
    () =>
      masterGuideRequirements.filter((r) => section === "Todas" || r.section === section),
    [masterGuideRequirements, section],
  );

  const handleOpenEvidence = (req: MasterGuideRequirement) => {
    setSelectedReq(req);
    setEvidenceText(req.evidenceText || "");
    setEvidenceDoc(req.evidencePhotoLabel || "Evidencia_Campodex_2027.jpg");
  };

  const handleSubmit = () => {
    if (!selectedReq || !evidenceText.trim()) return;
    const ok = submitMasterGuideEvidence(selectedReq.id, evidenceText, evidenceDoc);
    if (ok) setSelectedReq(null);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Carpeta Guía Mayor"
        subtitle="Expediente digital y evidencias"
        back
      />

      {/* Progress Hero */}
      <View style={[styles.hero, { overflow: "hidden", padding: 0 }]}>
        <Image
          source={CAMP_PHOTOS.masterGuide}
          style={{ width: "100%", height: 148 }}
          resizeMode="cover"
        />
        <View style={{ padding: 16 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroEyebrow}>EXPEDIENTE FORMATIVO · {user.clubName.toUpperCase()}</Text>
            <Text style={styles.heroTitle}>{user.fullName}</Text>
            <Text style={styles.heroSub}>
              {approvedCount} de {masterGuideRequirements.length} requisitos aprobados
            </Text>
          </View>
          <View style={styles.heroIcon}>
            <Award size={20} color="#EFC43B" />
          </View>
        </View>
        <View style={{ marginTop: 14 }}>
          <ProgressBar
            value={pct}
            label="Progreso de carpeta"
            tint="#EFC43B"
            trackColor="rgba(247,248,245,0.16)"
            labelColor="rgba(247,248,245,0.75)"
            percentColor="#EFC43B"
          />
        </View>
        </View>
      </View>

      {/* Self-Approval Protection Notice */}
      <View style={[styles.notice, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Lock size={14} color={theme.secondary} />
        <Text style={{ flex: 1, fontSize: 12, color: theme.muted, lineHeight: 17 }}>
          Puedes completar y enviar tus evidencias; la aprobación oficial corresponde exclusivamente a tu director de club o instructor autorizado.
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {SECTIONS.map((s) => (
          <Chip key={s} label={s} active={section === s} onPress={() => setSection(s)} />
        ))}
      </ScrollView>

      <View style={{ gap: 10 }}>
        {visible.map((req) => {
          const isApproved = req.status === "approved";
          const isSubmitted = req.status === "submitted";
          const isChanges = req.status === "changes_requested";
          return (
            <View
              key={req.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 8 }]}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary }}>
                  {req.section.toUpperCase()}
                </Text>
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: isApproved
                        ? theme.secondarySoft
                        : isSubmitted
                          ? theme.accentSoft
                          : isChanges
                            ? theme.dangerSoft
                            : theme.bg,
                    },
                  ]}
                >
                  {isApproved ? (
                    <BadgeCheck size={11} color={theme.secondary} />
                  ) : (
                    <Clock size={11} color={isSubmitted ? theme.amber : isChanges ? theme.danger : theme.muted} />
                  )}
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "700",
                      color: isApproved
                        ? theme.secondary
                        : isSubmitted
                          ? theme.amber
                          : isChanges
                            ? theme.danger
                            : theme.muted,
                    }}
                  >
                    {isApproved
                      ? "Aprobado"
                      : isSubmitted
                        ? "En revisión"
                        : isChanges
                          ? "Ajustes solicitados"
                          : "Pendiente"}
                  </Text>
                </View>
              </View>

              <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>{req.title}</Text>
              <Text style={{ fontSize: 12.5, color: theme.muted, lineHeight: 18 }}>
                {req.description}
              </Text>

              {req.evidenceText && (
                <View style={[styles.evidenceBox, { backgroundColor: theme.bg }]}>
                  <FileText size={13} color={theme.secondary} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 12, color: theme.ink }}>{req.evidenceText}</Text>
                    {req.evidencePhotoLabel && (
                      <Text style={{ fontSize: 11, color: theme.secondary, marginTop: 2 }}>
                        Adjunto: {req.evidencePhotoLabel}
                      </Text>
                    )}
                  </View>
                </View>
              )}

              {req.reviewerFeedback && (
                <Text style={{ fontSize: 12, color: isApproved ? theme.secondary : theme.danger }}>
                  {req.reviewerName}: “{req.reviewerFeedback}”
                </Text>
              )}

              {!isApproved && role === "camper" && (
                <Button
                  size="sm"
                  variant={isSubmitted ? "secondary" : "primary"}
                  onPress={() => handleOpenEvidence(req)}
                  style={{ marginTop: 2 }}
                >
                  <Upload size={13} color={isSubmitted ? theme.ink : theme.primaryInk} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: isSubmitted ? theme.ink : theme.primaryInk,
                    }}
                  >
                    {isSubmitted ? "Actualizar evidencia" : "Enviar evidencia"}
                  </Text>
                </Button>
              )}
            </View>
          );
        })}
      </View>

      <BottomSheet
        open={Boolean(selectedReq)}
        onClose={() => setSelectedReq(null)}
        title="Enviar evidencia"
        subtitle={selectedReq?.title}
      >
        <View style={{ gap: 12 }}>
          <Text style={{ fontSize: 12.5, color: theme.muted }}>
            Describe cómo completaste este requisito. Tu director revisará la evidencia antes de aprobarla.
          </Text>
          <TextInput
            value={evidenceText}
            onChangeText={setEvidenceText}
            multiline
            numberOfLines={4}
            placeholder="Describe tu práctica, fecha y detalles..."
            placeholderTextColor={theme.muted}
            style={[
              styles.textArea,
              { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
            ]}
          />
          <TextInput
            value={evidenceDoc}
            onChangeText={setEvidenceDoc}
            placeholder="Nombre de fotografía o documento adjunto"
            placeholderTextColor={theme.muted}
            style={[
              styles.input,
              { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
            ]}
          />
          <Button fullWidth onPress={handleSubmit}>
            <Send size={14} color={theme.primaryInk} />
            <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>
              Enviar a revisión del director
            </Text>
          </Button>
        </View>
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  hero: { backgroundColor: "#102C36", borderRadius: 18, padding: 18 },
  heroEyebrow: { color: "#EFC43B", fontSize: 9.5, fontWeight: "700", letterSpacing: 1 },
  heroTitle: { color: "#F7F8F5", fontSize: 20, fontWeight: "700", marginTop: 4 },
  heroSub: { color: "rgba(247,248,245,0.72)", fontSize: 12, marginTop: 2 },
  heroIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "rgba(239,196,59,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  evidenceBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  input: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  textArea: {
    minHeight: 92,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontSize: 13.5,
    textAlignVertical: "top",
  },
});
